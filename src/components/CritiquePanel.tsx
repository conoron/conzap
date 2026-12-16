import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Download,
  ExternalLink,
  MessageSquare,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import {
  JUNE_JORDAN_CHECKLIST,
  analyzePoemForCritique,
  type ChecklistItemDef,
} from '../services/critiqueEngine';
import { downloadCritiqueReportAsTxt, serializePoemToText } from '../services/localFiles';
import type { PoemCritiqueData, PoemDraft } from '../types/poetry';

interface CritiquePanelProps {
  poem: PoemDraft;
  critiqueData: PoemCritiqueData;
  onUpdateCritique: (next: PoemCritiqueData) => void;
  onApplyUnpunctuatedText: (nextContent: string) => void;
}

export const CritiquePanel: React.FC<CritiquePanelProps> = ({
  poem,
  critiqueData,
  onUpdateCritique,
  onApplyUnpunctuatedText,
}) => {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [showUnpunctuatedPreview, setShowUnpunctuatedPreview] = useState(false);
  const [openNoteIds, setOpenNoteIds] = useState<Set<string>>(new Set());
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['core', 'technical', 'arc'])
  );

  const speechAvailable =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      if (speechAvailable) {
        window.speechSynthesis.cancel();
      }
    };
  }, [poem.id, speechAvailable]);

  const analysis = useMemo(
    () => analyzePoemForCritique(poem.content),
    [poem.content]
  );

  const checkedSet = useMemo(
    () => new Set(critiqueData.checkedIds),
    [critiqueData.checkedIds]
  );

  const handleToggleSpeech = () => {
    if (!speechAvailable) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    const spokenText = `${poem.title ? poem.title + '.\n\n' : ''}${poem.content}`;
    if (!spokenText.trim()) return;

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(spokenText);
    utterance.rate = 0.92;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const toggleCheck = (id: string) => {
    const next = new Set(checkedSet);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    onUpdateCritique({
      ...critiqueData,
      checkedIds: Array.from(next),
      updatedAt: Date.now(),
    });
  };

  const updateNote = (id: string, value: string) => {
    onUpdateCritique({
      ...critiqueData,
      notes: {
        ...critiqueData.notes,
        [id]: value,
      },
      updatedAt: Date.now(),
    });
  };

  const toggleNoteEditor = (id: string) => {
    setOpenNoteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSection = (sec: string) => {
    setExpandedSections((prev) => {
      const next = new Set(prev);
      if (next.has(sec)) next.delete(sec);
      else next.add(sec);
      return next;
    });
  };

  const handleResetChecklist = () => {
    onUpdateCritique({
      checkedIds: [],
      notes: {},
      updatedAt: Date.now(),
    });
  };

  const renderDiagnosticSummary = (key?: ChecklistItemDef['diagnosticKey']) => {
    if (!key || !poem.content.trim()) return null;

    switch (key) {
      case 'density':
        return (
          <span>
            {analysis.wordCount} words across {analysis.lineCount} lines ({analysis.stanzaCount}{' '}
            {analysis.stanzaCount === 1 ? 'stanza' : 'stanzas'})
          </span>
        );
      case 'toBe':
        if (analysis.toBeMatches.length === 0) {
          return (
            <span className="text-emerald-700 dark:text-emerald-400">
              No forms of “to be” detected
            </span>
          );
        }
        return (
          <span className="text-amber-700 dark:text-amber-400">
            {analysis.toBeMatches.length} found:{' '}
            {analysis.toBeMatches
              .slice(0, 4)
              .map((m) => `L${m.line} (${m.word})`)
              .join(', ')}
            {analysis.toBeMatches.length > 4 ? ` +${analysis.toBeMatches.length - 4} more` : ''}
          </span>
        );
      case 'diction':
        return (
          <span>
            {analysis.uniqueWordRatio}% unique vocabulary
            {analysis.clicheMatches.length > 0
              ? ` · Cliché check: "${analysis.clicheMatches[0].phrase}" (L${analysis.clicheMatches[0].line})`
              : ' · No common clichés flagged'}
          </span>
        );
      case 'abstractions':
        if (analysis.abstractMatches.length === 0) {
          return (
            <span className="text-emerald-700 dark:text-emerald-400">
              Grounded diction — no common abstract nouns flagged
            </span>
          );
        }
        return (
          <span className="text-amber-700 dark:text-amber-400">
            Abstract words ({analysis.abstractMatches.length}):{' '}
            {analysis.abstractMatches
              .slice(0, 4)
              .map((m) => `L${m.line} (${m.word})`)
              .join(', ')}
          </span>
        );
      case 'lineBreaks':
        if (analysis.weakLineBreaks.length === 0) {
          return (
            <span className="text-emerald-700 dark:text-emerald-400">
              All line endings land on content words
            </span>
          );
        }
        return (
          <span className="text-amber-700 dark:text-amber-400">
            Lines ending on articles/prepositions:{' '}
            {analysis.weakLineBreaks
              .slice(0, 4)
              .map((b) => `L${b.line} (“${b.endWord}”)`)
              .join(', ')}
          </span>
        );
      case 'rhythm':
        return (
          <span>
            {analysis.syllableMin}–{analysis.syllableMax} syllables per line (avg{' '}
            {analysis.syllableAvg})
          </span>
        );
      case 'sound':
        if (analysis.soundClusters.length === 0) {
          return <span>No strong alliterative clusters detected</span>;
        }
        return (
          <span>
            Alliteration:{' '}
            {analysis.soundClusters
              .slice(0, 3)
              .map((c) => `L${c.line} (${c.words.join(' / ')})`)
              .join(' · ')}
          </span>
        );
      case 'rhyme':
        return <span>Detected pattern: {analysis.rhymeSchemeSummary}</span>;
      case 'voice':
        return <span>Pronoun perspective: {analysis.voiceSummary}</span>;
      case 'punctuation':
        return (
          <span>
            {analysis.punctuation.total} marks ({analysis.punctuation.commas} commas,{' '}
            {analysis.punctuation.periods} periods, {analysis.punctuation.dashes} dashes,{' '}
            {analysis.punctuation.questions} ?)
          </span>
        );
      default:
        return null;
    }
  };

  const handleExportReport = () => {
    const lines: string[] = [
      `CRITIQUE REPORT — ${poem.title || 'Untitled Poem'}`,
      `Guide: June Jordan's Guidelines for Critiquing a Poem (Poets.org)`,
      `Reviewed: ${checkedSet.size} of ${JUNE_JORDAN_CHECKLIST.length} guidelines`,
      '',
      '—'.repeat(40),
      '',
      serializePoemToText(poem),
      '',
      '—'.repeat(40),
      '',
      'AUTOMATED TECHNICAL SUMMARY',
      `Lines: ${analysis.lineCount} · Words: ${analysis.wordCount} · Stanzas: ${analysis.stanzaCount}`,
      `Unique Diction: ${analysis.uniqueWordRatio}%`,
      `Forms of "to be": ${analysis.toBeMatches.length}`,
      `Abstract nouns flagged: ${analysis.abstractMatches.length}`,
      `Syllables per line: ${analysis.syllableMin}–${analysis.syllableMax} (avg ${analysis.syllableAvg})`,
      `Rhyme pattern: ${analysis.rhymeSchemeSummary}`,
      `Punctuation marks: ${analysis.punctuation.total}`,
      '',
      'CHECKLIST & NOTES',
    ];

    for (const item of JUNE_JORDAN_CHECKLIST) {
      const mark = checkedSet.has(item.id) ? '[x]' : '[ ]';
      lines.push(`${mark} ${item.title}`);
      const note = critiqueData.notes[item.id]?.trim();
      if (note) {
        lines.push(`    Note: ${note}`);
      }
    }

    downloadCritiqueReportAsTxt(poem, lines.join('\n'));
  };

  const sections: Array<{ id: ChecklistItemDef['section']; title: string }> = [
    { id: 'core', title: '01. Core Questions' },
    { id: 'technical', title: '02. Technical Checklist' },
    { id: 'arc', title: '03. Arc, Tradition & Closing' },
  ];

  return (
    <div className="flex flex-1 flex-col overflow-hidden">
      {/* Top Critique Controls */}
      <div className="border-b border-zinc-200 p-3.5 dark:border-zinc-800">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
              June Jordan Critique Guide
            </h3>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              <span className="font-mono tabular-nums">
                {checkedSet.size}/{JUNE_JORDAN_CHECKLIST.length}
              </span>{' '}
              guidelines reviewed
            </p>
          </div>
          <a
            href="https://poets.org/june-jordans-guidelines-critiquing-poem"
            target="_blank"
            rel="noopener noreferrer"
            title="Open original guide on Poets.org"
            className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline dark:text-blue-400"
          >
            <span>Poets.org</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>

        {/* Read Aloud + Export + Punctuation Test */}
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {speechAvailable && (
            <button
              type="button"
              onClick={handleToggleSpeech}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                isSpeaking
                  ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                  : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
              }`}
            >
              {isSpeaking ? (
                <>
                  <Square className="h-3 w-3 fill-current" />
                  Stop Reading
                </>
              ) : (
                <>
                  <Volume2 className="h-3.5 w-3.5" />
                  Read Aloud
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowUnpunctuatedPreview((v) => !v)}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              showUnpunctuatedPreview
                ? 'border-blue-600 bg-blue-50 text-blue-700 dark:border-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            Test No Punctuation
          </button>

          <button
            type="button"
            onClick={handleExportReport}
            title="Download critique & notes as .txt"
            className="inline-flex items-center gap-1 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Download className="h-3.5 w-3.5" />
            Export
          </button>
        </div>

        {/* Punctuation-Free Exercise Preview */}
        {showUnpunctuatedPreview && (
          <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-3 dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-[11px] font-medium text-zinc-700 dark:text-zinc-300">
              Punctuation-Free Exercise
            </p>
            <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400">
              See if your line breaks and syntax stand on their own without commas, dashes, or dots.
            </p>
            <pre className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap rounded bg-zinc-50 p-2 font-serif text-xs leading-relaxed text-zinc-800 dark:bg-zinc-950 dark:text-zinc-200">
              {analysis.strippedPunctuationText || '(Empty draft)'}
            </pre>
            {analysis.punctuation.total > 0 && (
              <div className="mt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onApplyUnpunctuatedText(analysis.strippedPunctuationText);
                    setShowUnpunctuatedPreview(false);
                  }}
                  className="rounded-md bg-zinc-900 px-2.5 py-1 text-[11px] font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
                >
                  Apply to Draft
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Checklist Sections */}
      <div className="flex-1 overflow-y-auto p-3.5">
        <div className="space-y-4">
          {sections.map((section) => {
            const items = JUNE_JORDAN_CHECKLIST.filter((i) => i.section === section.id);
            const isOpen = expandedSections.has(section.id);
            const sectionDone = items.filter((i) => checkedSet.has(i.id)).length;

            return (
              <section key={section.id}>
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className="mb-2 flex w-full items-center justify-between border-b border-zinc-200 pb-1.5 text-left dark:border-zinc-800"
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 text-zinc-400" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 text-zinc-400" />
                    )}
                    {section.title}
                  </span>
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {sectionDone}/{items.length}
                  </span>
                </button>

                {isOpen && (
                  <div className="space-y-2">
                    {items.map((item) => {
                      const isChecked = checkedSet.has(item.id);
                      const noteValue = critiqueData.notes[item.id] ?? '';
                      const isNoteOpen = openNoteIds.has(item.id) || noteValue.trim().length > 0;
                      const diagnostic = renderDiagnosticSummary(item.diagnosticKey);

                      return (
                        <div
                          key={item.id}
                          className={`rounded-lg border p-2.5 transition-colors ${
                            isChecked
                              ? 'border-zinc-200 bg-zinc-50/70 dark:border-zinc-800/80 dark:bg-zinc-900/40'
                              : 'border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => toggleCheck(item.id)}
                              aria-label={`Mark "${item.title}" as reviewed`}
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                                isChecked
                                  ? 'border-blue-600 bg-blue-600 text-white dark:border-blue-500 dark:bg-blue-500'
                                  : 'border-zinc-300 bg-white hover:border-blue-500 dark:border-zinc-600 dark:bg-zinc-800'
                              }`}
                            >
                              {isChecked && <Check className="h-3 w-3" />}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <span
                                  className={`text-xs font-semibold leading-snug ${
                                    isChecked
                                      ? 'text-zinc-500 line-through dark:text-zinc-400'
                                      : 'text-zinc-900 dark:text-zinc-100'
                                  }`}
                                >
                                  {item.title}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => toggleNoteEditor(item.id)}
                                  title="Add critique note"
                                  className="shrink-0 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                                >
                                  <MessageSquare className="h-3 w-3" />
                                </button>
                              </div>

                              <p className="mt-1 text-[11px] leading-relaxed text-zinc-500 dark:text-zinc-400">
                                {item.prompt}
                              </p>

                              {diagnostic && (
                                <div className="mt-1.5 border-t border-zinc-100 pt-1.5 font-mono text-[11px] leading-snug text-zinc-600 dark:border-zinc-800 dark:text-zinc-300">
                                  {diagnostic}
                                </div>
                              )}

                              {isNoteOpen && (
                                <textarea
                                  rows={2}
                                  value={noteValue}
                                  onChange={(e) => updateNote(item.id, e.target.value)}
                                  placeholder="Write your critique observation..."
                                  className="mt-2 w-full resize-y rounded-md border border-zinc-200 bg-zinc-50 px-2 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:bg-white focus:outline-none dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100 dark:focus:bg-zinc-900"
                                />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })}
        </div>

        {(checkedSet.size > 0 || Object.keys(critiqueData.notes).length > 0) && (
          <div className="mt-5 flex justify-end border-t border-zinc-200 pt-3 dark:border-zinc-800">
            <button
              type="button"
              onClick={handleResetChecklist}
              className="inline-flex items-center gap-1 text-[11px] text-zinc-500 hover:text-rose-600 dark:text-zinc-400 dark:hover:text-rose-400"
            >
              <RotateCcw className="h-3 w-3" />
              Reset Critique Checklist
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
