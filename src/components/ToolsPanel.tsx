import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  CornerDownLeft,
  Download,
  History,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { CritiquePanel } from './CritiquePanel';
import type { SynonymLookupResult } from '../services/synonymEngine';
import type {
  ActivityHistoryEntry,
  PoemCritiqueData,
  PoemDraft,
  PoemRevision,
  RhymeMatch,
  RhymeQueryResult,
  SpellIssue,
} from '../types/poetry';

export type ToolsTab = 'word' | 'spell' | 'history' | 'critique';

interface ToolsPanelProps {
  activeTab: ToolsTab;
  onTabChange: (tab: ToolsTab) => void;
  lexiconReady: boolean;
  // Word Lookup (Rhymes + Synonyms) Props
  lookupQuery: string;
  onLookupQueryChange: (q: string) => void;
  rhymeResult: RhymeQueryResult | null;
  synonymResult: SynonymLookupResult | null;
  isLoadingSynonyms: boolean;
  hasHighlightedSelection: boolean;
  autoLookupOnSelect: boolean;
  onToggleAutoLookup: () => void;
  onApplyWordToEditor: (word: string) => void;
  onFindWordFromCursor: () => void;
  // Spell Props
  spellIssues: SpellIssue[];
  personalDict: string[];
  onReplaceSpelling: (issue: SpellIssue, replacement: string) => void;
  onReplaceAllSpelling: (cleanWord: string, replacement: string) => void;
  onIgnoreWord: (cleanWord: string) => void;
  onAddToPersonalDict: (word: string) => void;
  onRemoveFromPersonalDict: (word: string) => void;
  // History Props
  activePoemTitle: string;
  poemRevisions: PoemRevision[];
  activityHistory: ActivityHistoryEntry[];
  onSaveSnapshot: (note?: string) => void;
  onRestoreRevision: (revision: PoemRevision) => void;
  onExportRevision: (revision: PoemRevision) => void;
  onSelectPoemFromHistory: (poemId: string) => void;
  onClearActivityHistory: () => void;
  // Critique Props
  activePoem: PoemDraft | null;
  critiqueData: PoemCritiqueData;
  onUpdateCritique: (next: PoemCritiqueData) => void;
  onApplyUnpunctuatedText: (nextContent: string) => void;
  onCloseMobile?: () => void;
}

type WordViewMode = 'both' | 'rhymes' | 'synonyms';

export const ToolsPanel: React.FC<ToolsPanelProps> = ({
  activeTab,
  onTabChange,
  lexiconReady,
  lookupQuery,
  onLookupQueryChange,
  rhymeResult,
  synonymResult,
  isLoadingSynonyms,
  hasHighlightedSelection,
  autoLookupOnSelect,
  onToggleAutoLookup,
  onApplyWordToEditor,
  onFindWordFromCursor,
  spellIssues,
  personalDict,
  onReplaceSpelling,
  onReplaceAllSpelling,
  onIgnoreWord,
  onAddToPersonalDict,
  onRemoveFromPersonalDict,
  activePoemTitle,
  poemRevisions,
  activityHistory,
  onSaveSnapshot,
  onRestoreRevision,
  onExportRevision,
  onSelectPoemFromHistory,
  onClearActivityHistory,
  activePoem,
  critiqueData,
  onUpdateCritique,
  onApplyUnpunctuatedText,
  onCloseMobile,
}) => {
  const [wordView, setWordView] = useState<WordViewMode>('both');
  const [rhymeKind, setRhymeKind] = useState<'perfect' | 'slant'>('perfect');
  const [syllableFilter, setSyllableFilter] = useState<number | 'all'>('all');
  const [feedbackWord, setFeedbackWord] = useState<string | null>(null);
  const [clickAction, setClickAction] = useState<'apply' | 'copy'>('apply');
  const [newCustomWord, setNewCustomWord] = useState('');
  const [showPersonalDict, setShowPersonalDict] = useState(false);
  const [historySubTab, setHistorySubTab] = useState<'versions' | 'activity'>('versions');
  const [snapshotNote, setSnapshotNote] = useState('');
  const [expandedRevisionId, setExpandedRevisionId] = useState<string | null>(null);

  const displayedRhymes = useMemo(() => {
    if (!rhymeResult) return [];
    const base = rhymeKind === 'perfect' ? rhymeResult.perfect : rhymeResult.slant;
    if (syllableFilter === 'all') return base;
    if (syllableFilter === 3) return base.filter((m) => m.syllables >= 3);
    return base.filter((m) => m.syllables === syllableFilter);
  }, [rhymeResult, rhymeKind, syllableFilter]);

  const groupedRhymes = useMemo(() => {
    const groups = new Map<number, RhymeMatch[]>();
    for (const match of displayedRhymes) {
      const bucketKey = match.syllables >= 3 ? 3 : match.syllables;
      const list = groups.get(bucketKey) ?? [];
      list.push(match);
      groups.set(bucketKey, list);
    }
    return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
  }, [displayedRhymes]);

  const handleWordChipClick = async (word: string) => {
    if (clickAction === 'apply') {
      onApplyWordToEditor(word);
    } else {
      try {
        await navigator.clipboard.writeText(word);
      } catch {
        // Clipboard unavailable
      }
    }
    setFeedbackWord(word);
    setTimeout(() => setFeedbackWord((curr) => (curr === word ? null : curr)), 1200);
  };

  const handleAddCustomWordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCustomWord.trim().toLowerCase().replace(/[^a-z'-]/g, '');
    if (cleaned) {
      onAddToPersonalDict(cleaned);
      setNewCustomWord('');
    }
  };

  const totalSynonymsCount =
    (synonymResult?.synonyms.length ?? 0) + (synonymResult?.evocative.length ?? 0);

  return (
    <aside className="flex h-full w-full flex-col border-l border-zinc-200 bg-zinc-50/80 text-zinc-900 dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100">
      {/* Header & Segmented Tab Switcher */}
      <div className="border-b border-zinc-200 p-3 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-1 items-center gap-1 rounded-lg bg-zinc-200/70 p-1 dark:bg-zinc-900">
            <button
              type="button"
              onClick={() => onTabChange('word')}
              className={`flex-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                activeTab === 'word'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              Rhymes
            </button>
            <button
              type="button"
              onClick={() => onTabChange('spell')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                activeTab === 'spell'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <span>Spell</span>
              {spellIssues.length > 0 && (
                <span className="font-mono text-[10px] tabular-nums text-rose-600 dark:text-rose-400">
                  {spellIssues.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('critique')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                activeTab === 'critique'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <span>Critique</span>
              {critiqueData.checkedIds.length > 0 && (
                <span className="font-mono text-[10px] tabular-nums text-blue-600 dark:text-blue-400">
                  {critiqueData.checkedIds.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onTabChange('history')}
              className={`flex flex-1 items-center justify-center gap-1 rounded-md px-1.5 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                activeTab === 'history'
                  ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                  : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
              }`}
            >
              <span>History</span>
              {poemRevisions.length > 0 && (
                <span className="font-mono text-[10px] tabular-nums text-zinc-400">
                  {poemRevisions.length}
                </span>
              )}
            </button>
          </div>
          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close tools panel"
              className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 lg:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* RHYMES & SYNONYMS TAB */}
      {activeTab === 'word' ? (
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="border-b border-zinc-200 p-3.5 dark:border-zinc-800">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => onLookupQueryChange(e.target.value)}
                placeholder="Highlight a word or search here..."
                className="w-full rounded-md border border-zinc-200 bg-white py-2 pl-8 pr-8 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-500"
              />
              {lookupQuery && (
                <button
                  type="button"
                  onClick={() => onLookupQueryChange('')}
                  aria-label="Clear lookup word"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between gap-2 text-[11px]">
              <button
                type="button"
                onClick={onFindWordFromCursor}
                className="font-medium text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                Use cursor word
              </button>

              <div className="flex items-center gap-3 text-zinc-500 dark:text-zinc-400">
                <button
                  type="button"
                  onClick={onToggleAutoLookup}
                  title="Automatically look up words when highlighted in editor"
                  className={`transition-colors ${
                    autoLookupOnSelect
                      ? 'font-medium text-zinc-800 dark:text-zinc-200'
                      : 'text-zinc-400 dark:text-zinc-500'
                  }`}
                >
                  Auto-sync: {autoLookupOnSelect ? 'On' : 'Off'}
                </button>
                <span aria-hidden="true">·</span>
                <button
                  type="button"
                  onClick={() => setClickAction((m) => (m === 'apply' ? 'copy' : 'apply'))}
                  className="inline-flex items-center gap-1 font-medium text-zinc-800 hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400"
                >
                  {clickAction === 'apply' ? (
                    <>
                      <CornerDownLeft className="h-3 w-3" />
                      {hasHighlightedSelection ? 'Replace' : 'Insert'}
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Active Word Metadata & View Filter */}
            {lookupQuery.trim() && (
              <div className="mt-3 border-t border-zinc-200 pt-2.5 dark:border-zinc-800">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-serif text-xl font-semibold text-zinc-900 dark:text-zinc-100">
                    {rhymeResult?.query || lookupQuery.trim().toLowerCase()}
                  </span>
                  {rhymeResult && (
                    <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                      {rhymeResult.syllables} {rhymeResult.syllables === 1 ? 'syl' : 'syls'}
                      {rhymeResult.meter ? ` · ${rhymeResult.meter}` : ''}
                    </span>
                  )}
                </div>

                {/* View Mode: Both / Rhymes / Synonyms */}
                <div className="mt-2.5 flex items-center gap-1 rounded-md bg-zinc-200/60 p-0.5 dark:bg-zinc-900">
                  <button
                    type="button"
                    onClick={() => setWordView('both')}
                    className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      wordView === 'both'
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setWordView('synonyms')}
                    className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      wordView === 'synonyms'
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    Synonyms ({totalSynonymsCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setWordView('rhymes')}
                    className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      wordView === 'rhymes'
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    Rhymes ({(rhymeResult?.perfect.length ?? 0) + (rhymeResult?.slant.length ?? 0)})
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Lookup Results Area */}
          <div className="flex-1 overflow-y-auto p-3.5">
            {!lookupQuery.trim() ? (
              <div className="py-10 text-center">
                <Sparkles className="mx-auto mb-2 h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Rhyming Dictionary &amp; Thesaurus
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                  Highlight any word in your poem—or type a word above—to discover synonyms, evocative alternatives, and phonetic rhymes.
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                {/* SYNONYMS & ALTERNATIVE VOCABULARY SECTION */}
                {(wordView === 'both' || wordView === 'synonyms') && (
                  <section>
                    <div className="mb-2 flex items-center justify-between border-b border-zinc-200 pb-1 dark:border-zinc-800">
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        Synonyms &amp; Alternatives
                      </span>
                      {isLoadingSynonyms ? (
                        <span className="text-[11px] text-zinc-400">Refining...</span>
                      ) : (
                        <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                          {totalSynonymsCount}
                        </span>
                      )}
                    </div>

                    {totalSynonymsCount === 0 && !isLoadingSynonyms ? (
                      <p className="py-2 text-xs text-zinc-500 dark:text-zinc-400">
                        No synonyms found for “{lookupQuery.trim()}”. Try a root form (e.g. “shadow”, “shine”, “quiet”).
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {synonymResult && synonymResult.synonyms.length > 0 && (
                          <div>
                            <p className="mb-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                              Direct Synonyms
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {synonymResult.synonyms.map((word) => {
                                const isUsed = feedbackWord === word;
                                return (
                                  <div
                                    key={`syn-${word}`}
                                    className={`group inline-flex items-center rounded-md border text-xs transition-colors ${
                                      isUsed
                                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                                        : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleWordChipClick(word)}
                                      title={
                                        clickAction === 'apply'
                                          ? hasHighlightedSelection
                                            ? `Replace selection with "${word}"`
                                            : `Insert "${word}"`
                                          : `Copy "${word}"`
                                      }
                                      className="inline-flex items-center gap-1 px-2 py-1 hover:text-blue-600 dark:hover:text-blue-400"
                                    >
                                      <span>{word}</span>
                                      {isUsed && <Check className="h-3 w-3" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onLookupQueryChange(word)}
                                      title={`Explore rhymes & synonyms for "${word}"`}
                                      aria-label={`Explore ${word}`}
                                      className="border-l border-zinc-100 px-1 py-1 text-zinc-400 hover:text-zinc-800 dark:border-zinc-800 dark:hover:text-zinc-200"
                                    >
                                      <ArrowUpRight className="h-3 w-3" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {synonymResult && synonymResult.evocative.length > 0 && (
                          <div>
                            <p className="mb-1.5 text-[11px] font-medium text-zinc-500 dark:text-zinc-400">
                              Evocative &amp; Poetic Imagery
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {synonymResult.evocative.map((word) => {
                                const isUsed = feedbackWord === word;
                                return (
                                  <div
                                    key={`ev-${word}`}
                                    className={`inline-flex items-center rounded-md border text-xs transition-colors ${
                                      isUsed
                                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                                        : 'border-zinc-200 bg-white/80 text-zinc-700 hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/70 dark:text-zinc-300 dark:hover:border-zinc-700'
                                    }`}
                                  >
                                    <button
                                      type="button"
                                      onClick={() => handleWordChipClick(word)}
                                      className="inline-flex items-center gap-1 px-2 py-1 hover:text-blue-600 dark:hover:text-blue-400"
                                    >
                                      <span>{word}</span>
                                      {isUsed && <Check className="h-3 w-3" />}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onLookupQueryChange(word)}
                                      title={`Explore rhymes & synonyms for "${word}"`}
                                      aria-label={`Explore ${word}`}
                                      className="border-l border-zinc-100 px-1 py-1 text-zinc-400 hover:text-zinc-800 dark:border-zinc-800 dark:hover:text-zinc-200"
                                    >
                                      <ArrowUpRight className="h-3 w-3" />
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                )}

                {/* RHYMES SECTION */}
                {(wordView === 'both' || wordView === 'rhymes') && (
                  <section>
                    <div className="mb-2 flex items-center justify-between border-b border-zinc-200 pb-1 dark:border-zinc-800">
                      <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                        Rhyming Words
                      </span>
                      <div className="flex items-center gap-2 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setRhymeKind('perfect')}
                          className={`transition-colors ${
                            rhymeKind === 'perfect'
                              ? 'font-semibold text-blue-600 dark:text-blue-400'
                              : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                          }`}
                        >
                          Perfect ({rhymeResult?.perfect.length ?? 0})
                        </button>
                        <span className="text-zinc-300 dark:text-zinc-700">/</span>
                        <button
                          type="button"
                          onClick={() => setRhymeKind('slant')}
                          className={`transition-colors ${
                            rhymeKind === 'slant'
                              ? 'font-semibold text-blue-600 dark:text-blue-400'
                              : 'text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200'
                          }`}
                        >
                          Slant ({rhymeResult?.slant.length ?? 0})
                        </button>
                      </div>
                    </div>

                    {/* Syllable Filter */}
                    {rhymeResult?.foundInLexicon && (
                      <div className="mb-3 flex items-center gap-1 text-[11px]">
                        <span className="mr-1 text-zinc-500 dark:text-zinc-400">Syllables:</span>
                        {(['all', 1, 2, 3] as const).map((val) => (
                          <button
                            key={String(val)}
                            type="button"
                            onClick={() => setSyllableFilter(val)}
                            className={`rounded px-1.5 py-0.5 font-mono tabular-nums transition-colors ${
                              syllableFilter === val
                                ? 'bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900'
                                : 'text-zinc-600 hover:bg-zinc-200/70 dark:text-zinc-400 dark:hover:bg-zinc-800'
                            }`}
                          >
                            {val === 'all' ? 'All' : val === 3 ? '3+' : val}
                          </button>
                        ))}
                      </div>
                    )}

                    {!lexiconReady ? (
                      <p className="py-4 text-xs text-zinc-500 dark:text-zinc-400">
                        Loading phonetic rhyme lexicon...
                      </p>
                    ) : !rhymeResult?.foundInLexicon ? (
                      <p className="py-2 text-xs text-zinc-500 dark:text-zinc-400">
                        No phonetic rhyme entry for “{lookupQuery.trim()}”.
                      </p>
                    ) : groupedRhymes.length === 0 ? (
                      <p className="py-2 text-xs text-zinc-500 dark:text-zinc-400">
                        No {rhymeKind} rhymes match this syllable filter.
                      </p>
                    ) : (
                      <div className="space-y-3.5">
                        {groupedRhymes.map(([sylCount, matches]) => (
                          <div key={sylCount}>
                            <div className="mb-1.5 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                              <span className="font-medium">
                                {sylCount === 3
                                  ? '3+ Syllables'
                                  : `${sylCount} Syllable${sylCount > 1 ? 's' : ''}`}
                              </span>
                              <span className="font-mono tabular-nums">{matches.length}</span>
                            </div>
                            <div className="flex flex-wrap gap-1.5">
                              {matches.slice(0, wordView === 'both' ? 28 : 90).map((m) => {
                                const isUsed = feedbackWord === m.word;
                                return (
                                  <button
                                    key={m.word}
                                    type="button"
                                    onClick={() => handleWordChipClick(m.word)}
                                    title={`${m.word} · ${m.meter}${m.subkind ? ` · ${m.subkind}` : ''}`}
                                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs transition-colors ${
                                      isUsed
                                        ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                                        : 'border-zinc-200 bg-white text-zinc-800 hover:border-zinc-300 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:border-zinc-700 dark:hover:bg-zinc-800'
                                    }`}
                                  >
                                    <span>{m.word}</span>
                                    {isUsed && <Check className="h-3 w-3" />}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'spell' ? (
        /* SPELL CHECK TAB */
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto p-3.5">
            {!lexiconReady ? (
              <p className="py-8 text-center text-xs text-zinc-500 dark:text-zinc-400">
                Loading English dictionary...
              </p>
            ) : spellIssues.length === 0 ? (
              <div className="py-10 text-center">
                <CheckCircle2 className="mx-auto mb-2 h-6 w-6 text-emerald-600 dark:text-emerald-400" />
                <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  No spelling issues found
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Every word matches the dictionary or your personal lexicon.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                  <span>Flagged words in draft</span>
                  <span className="font-mono tabular-nums">{spellIssues.length}</span>
                </div>

                {spellIssues.map((issue) => (
                  <div
                    key={issue.id}
                    className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-rose-600 dark:text-rose-400">
                        {issue.word}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                        Line {issue.line}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      “{issue.lineText}”
                    </p>

                    {issue.suggestions.length > 0 ? (
                      <div className="mt-2.5 flex flex-wrap gap-1.5">
                        {issue.suggestions.map((sug) => (
                          <button
                            key={sug}
                            type="button"
                            onClick={() => onReplaceSpelling(issue, sug)}
                            className="rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:border-blue-500 dark:hover:bg-blue-950/60 dark:hover:text-blue-300"
                          >
                            {sug}
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-2 text-[11px] text-zinc-400">
                        No close dictionary suggestions.
                      </p>
                    )}

                    <div className="mt-2.5 flex items-center justify-between border-t border-zinc-100 pt-2 text-[11px] dark:border-zinc-800">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => onIgnoreWord(issue.cleanWord)}
                          className="text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                          Ignore
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddToPersonalDict(issue.cleanWord)}
                          className="text-blue-600 transition-colors hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                        >
                          + Dictionary
                        </button>
                      </div>
                      {issue.suggestions[0] && (
                        <button
                          type="button"
                          onClick={() => onReplaceAllSpelling(issue.cleanWord, issue.suggestions[0])}
                          className="text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
                        >
                          Fix all → {issue.suggestions[0]}
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Personal Dictionary Drawer */}
          <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
            <button
              type="button"
              onClick={() => setShowPersonalDict((v) => !v)}
              className="flex w-full items-center justify-between text-xs font-medium text-zinc-700 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
            >
              <span className="flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-zinc-500" />
                Personal Dictionary ({personalDict.length})
              </span>
              <span className="text-[11px] text-zinc-400">
                {showPersonalDict ? 'Hide' : 'Manage'}
              </span>
            </button>

            {showPersonalDict && (
              <div className="mt-2.5 space-y-2">
                <form onSubmit={handleAddCustomWordSubmit} className="flex gap-1.5">
                  <input
                    type="text"
                    value={newCustomWord}
                    onChange={(e) => setNewCustomWord(e.target.value)}
                    placeholder="Add poetic word..."
                    className="min-w-0 flex-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <button
                    type="submit"
                    aria-label="Add to personal dictionary"
                    className="rounded-md bg-zinc-900 px-2 py-1 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </form>

                {personalDict.length === 0 ? (
                  <p className="text-[11px] text-zinc-400">
                    Words you add to your dictionary appear here.
                  </p>
                ) : (
                  <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto pt-1">
                    {personalDict.map((w) => (
                      <span
                        key={w}
                        className="inline-flex items-center gap-1 rounded border border-zinc-200 bg-white px-2 py-0.5 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300"
                      >
                        {w}
                        <button
                          type="button"
                          onClick={() => onRemoveFromPersonalDict(w)}
                          aria-label={`Remove ${w}`}
                          className="text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : activeTab === 'critique' ? (
        activePoem ? (
          <CritiquePanel
            poem={activePoem}
            critiqueData={critiqueData}
            onUpdateCritique={onUpdateCritique}
            onApplyUnpunctuatedText={onApplyUnpunctuatedText}
          />
        ) : (
          <div className="flex flex-1 items-center justify-center p-6 text-center text-xs text-zinc-500 dark:text-zinc-400">
            Select or create a poem to critique it.
          </div>
        )
      ) : (
        /* HISTORY TAB (Poem Revisions & Workspace Activity) */
        <div className="flex flex-1 flex-col overflow-hidden">
          <div className="border-b border-zinc-200 p-3.5 dark:border-zinc-800">
            <div className="flex items-center gap-1 rounded-md bg-zinc-200/60 p-0.5 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setHistorySubTab('versions')}
                className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  historySubTab === 'versions'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Poem Versions ({poemRevisions.length})
              </button>
              <button
                type="button"
                onClick={() => setHistorySubTab('activity')}
                className={`flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  historySubTab === 'activity'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Activity Log ({activityHistory.length})
              </button>
            </div>

            {historySubTab === 'versions' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveSnapshot(snapshotNote.trim() || undefined);
                  setSnapshotNote('');
                }}
                className="mt-3 space-y-2"
              >
                <p className="truncate text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  {activePoemTitle || 'Untitled Poem'}
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={snapshotNote}
                    onChange={(e) => setSnapshotNote(e.target.value)}
                    placeholder="Version note (optional)..."
                    className="min-w-0 flex-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
                  />
                  <button
                    type="submit"
                    className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap dark:bg-blue-500 dark:hover:bg-blue-600"
                  >
                    Save Version
                  </button>
                </div>
              </form>
            )}
          </div>

          <div className="flex-1 overflow-y-auto p-3.5">
            {historySubTab === 'versions' ? (
              poemRevisions.length === 0 ? (
                <div className="py-10 text-center">
                  <History className="mx-auto mb-2 h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                  <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                    No saved versions yet
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
                    Versions are saved automatically as you revise, or click Save Version above anytime.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {poemRevisions.map((rev) => {
                    const isExpanded = expandedRevisionId === rev.id;
                    const linesCount = rev.content
                      .split('\n')
                      .filter((l) => l.trim()).length;
                    const wordsCount = rev.content.trim()
                      ? rev.content.trim().split(/\s+/).length
                      : 0;
                    const firstLine =
                      rev.content
                        .split('\n')
                        .map((l) => l.trim())
                        .find((l) => l.length > 0) ?? 'Empty draft';
                    const timeStr = new Date(rev.savedAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    });
                    const kindLabel =
                      rev.kind === 'manual'
                        ? 'Saved version'
                        : rev.kind === 'restore'
                          ? 'Pre-restore backup'
                          : 'Auto-saved';

                    return (
                      <div
                        key={rev.id}
                        className="rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedRevisionId(isExpanded ? null : rev.id)
                          }
                          className="w-full text-left"
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              {rev.note || kindLabel}
                            </span>
                            <span className="font-mono tabular-nums">{timeStr}</span>
                          </div>
                          <p className="mt-1 truncate text-xs text-zinc-600 dark:text-zinc-300">
                            {rev.title || 'Untitled Poem'} — {firstLine}
                          </p>
                          <div className="mt-1 flex items-center gap-1.5 font-mono text-[11px] tabular-nums text-zinc-400">
                            <span>{linesCount} lines</span>
                            <span aria-hidden="true">·</span>
                            <span>{wordsCount} words</span>
                          </div>
                        </button>

                        {isExpanded && (
                          <div className="mt-2.5 border-t border-zinc-100 pt-2.5 dark:border-zinc-800">
                            <pre className="max-h-48 overflow-y-auto whitespace-pre-wrap rounded-md bg-zinc-50 p-2.5 font-serif text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
                              {rev.content || '(Empty draft)'}
                            </pre>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => onExportRevision(rev)}
                                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1 text-[11px] font-medium text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
                              >
                                <Download className="h-3 w-3" />
                                Export .txt
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onRestoreRevision(rev);
                                  setExpandedRevisionId(null);
                                }}
                                className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Restore Version
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )
            ) : activityHistory.length === 0 ? (
              <div className="py-10 text-center">
                <Clock className="mx-auto mb-2 h-5 w-5 text-zinc-400 dark:text-zinc-600" />
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  No activity recorded yet
                </p>
                <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                  Creating, editing, moving, and exporting poems will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-2">
                <div className="mb-2 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
                  <span>Recent workspace activity</span>
                  <button
                    type="button"
                    onClick={onClearActivityHistory}
                    className="hover:text-rose-600 dark:hover:text-rose-400"
                  >
                    Clear log
                  </button>
                </div>
                {activityHistory.map((item) => {
                  const timeStr = new Date(item.timestamp).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  });
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectPoemFromHistory(item.poemId)}
                      className="w-full rounded-lg border border-zinc-200 bg-white px-3 py-2 text-left transition-colors hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                          {item.poemTitle || 'Untitled Poem'}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] tabular-nums text-zinc-400">
                          {timeStr}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                        {item.detail}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
};
