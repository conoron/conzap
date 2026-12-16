import React, { useMemo, useState } from 'react';
import {
  Check,
  ClipboardCheck,
  Download,
  Eye,
  Folder,
  History,
  Maximize2,
  Minimize2,
  Moon,
  Save,
  Sparkles,
  SpellCheck,
  Sun,
  Upload,
} from 'lucide-react';
import { analyzePoemLines } from '../services/lexiconEngine';
import { sanitizeFileName } from '../services/localFiles';
import type {
  DraftStatus,
  EditorFontStyle,
  PoemDraft,
  PoemFolder,
  SpellIssue,
} from '../types/poetry';

interface PoetryEditorProps {
  draft: PoemDraft;
  folders: PoemFolder[];
  fontStyle: EditorFontStyle;
  theme: 'light' | 'dark';
  focusMode: boolean;
  spellCheckEnabled: boolean;
  showScansion: boolean;
  spellIssues: SpellIssue[];
  revisionCount: number;
  textareaRef: React.RefObject<HTMLTextAreaElement | null>;
  saveToast: string | null;
  onUpdateDraft: (patch: Partial<PoemDraft>) => void;
  onMoveToFolder: (folderId: string) => void;
  onOpenHistory: () => void;
  onOpenCritique: () => void;
  onChangeFontStyle: (font: EditorFontStyle) => void;
  onToggleTheme: () => void;
  onToggleFocusMode: () => void;
  onToggleSpellCheck: () => void;
  onToggleScansion: () => void;
  onSaveToDisk: () => void;
  onDownloadTxt: () => void;
  onOpenImportModal: () => void;
  onOpenAbout: () => void;
  onCursorOrSelectionChange: (selectionStart: number, selectionEnd: number) => void;
  onHighlightLookupWord: (word: string, range: { start: number; end: number }, openPanel?: boolean) => void;
  onReplaceSpelling: (issue: SpellIssue, replacement: string) => void;
  onIgnoreWord: (cleanWord: string) => void;
  onAddToPersonalDict: (word: string) => void;
}

export const PoetryEditor: React.FC<PoetryEditorProps> = ({
  draft,
  folders,
  fontStyle,
  theme,
  focusMode,
  spellCheckEnabled,
  showScansion,
  spellIssues,
  revisionCount,
  textareaRef,
  saveToast,
  onUpdateDraft,
  onMoveToFolder,
  onOpenHistory,
  onOpenCritique,
  onChangeFontStyle,
  onToggleTheme,
  onToggleFocusMode,
  onToggleSpellCheck,
  onToggleScansion,
  onSaveToDisk,
  onDownloadTxt,
  onOpenImportModal,
  onOpenAbout,
  onCursorOrSelectionChange,
  onHighlightLookupWord,
  onReplaceSpelling,
  onIgnoreWord,
  onAddToPersonalDict,
}) => {
  const [cursorPos, setCursorPos] = useState(0);
  const [editingFileName, setEditingFileName] = useState(false);
  const [fileNameInput, setFileNameInput] = useState(draft.fileName);

  const fontClass =
    fontStyle === 'serif'
      ? 'font-serif text-[19px] leading-8 tracking-[0.005em]'
      : fontStyle === 'mono'
        ? 'font-mono text-[15px] leading-8'
        : 'font-sans text-[16px] leading-8';

  // Compute poem metrics
  const stats = useMemo(() => {
    const lines = draft.content.split('\n');
    const nonEmptyLines = lines.filter((l) => l.trim().length > 0).length;
    const words = draft.content.trim()
      ? draft.content.trim().split(/\s+/).length
      : 0;
    const lineAnalysis = analyzePoemLines(draft.content);
    const totalSyllables = lineAnalysis.reduce((acc, l) => acc + l.syllables, 0);
    return {
      nonEmptyLines,
      words,
      totalSyllables,
      lineAnalysis,
    };
  }, [draft.content]);

  // Active spell issue under cursor
  const activeIssue = useMemo(() => {
    if (!spellCheckEnabled || spellIssues.length === 0) return null;
    return (
      spellIssues.find(
        (issue) => cursorPos >= issue.startIndex && cursorPos <= issue.endIndex
      ) ?? null
    );
  }, [spellCheckEnabled, spellIssues, cursorPos]);

  // Build mirror segments with spellcheck wavy underlines
  const mirrorSegments = useMemo(() => {
    const text = draft.content;
    if (!spellCheckEnabled || spellIssues.length === 0) {
      return [{ text: text + '\n', issue: null as SpellIssue | null }];
    }

    const segments: Array<{ text: string; issue: SpellIssue | null }> = [];
    let lastIdx = 0;

    for (const issue of spellIssues) {
      if (issue.startIndex > lastIdx) {
        segments.push({
          text: text.slice(lastIdx, issue.startIndex),
          issue: null,
        });
      }
      segments.push({
        text: text.slice(issue.startIndex, issue.endIndex),
        issue,
      });
      lastIdx = issue.endIndex;
    }

    if (lastIdx < text.length) {
      segments.push({
        text: text.slice(lastIdx) + '\n',
        issue: null,
      });
    } else {
      segments.push({ text: '\n', issue: null });
    }

    return segments;
  }, [draft.content, spellCheckEnabled, spellIssues]);

  const handleSelectOrKeyUp = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    setCursorPos(start);
    onCursorOrSelectionChange(start, end);

    if (end > start) {
      const rawSelected = draft.content.slice(start, end);
      const trimmed = rawSelected.trim();
      if (/^[A-Za-z][A-Za-z'’-]{1,30}$/.test(trimmed)) {
        const leadingSpaces = rawSelected.indexOf(trimmed);
        onHighlightLookupWord(
          trimmed,
          {
            start: start + leadingSpaces,
            end: start + leadingSpaces + trimmed.length,
          },
          false
        );
      }
    }
  };

  const handleDoubleClick = () => {
    const el = textareaRef.current;
    if (!el) return;
    const start = el.selectionStart ?? 0;
    const end = el.selectionEnd ?? 0;
    if (end > start) {
      const rawSelected = draft.content.slice(start, end);
      const trimmed = rawSelected.trim();
      if (/^[A-Za-z][A-Za-z'’-]{1,30}$/.test(trimmed)) {
        const leadingSpaces = rawSelected.indexOf(trimmed);
        onHighlightLookupWord(
          trimmed,
          {
            start: start + leadingSpaces,
            end: start + leadingSpaces + trimmed.length,
          },
          true
        );
      }
    }
  };

  const commitFileName = () => {
    const sanitized = sanitizeFileName(fileNameInput || draft.title);
    setFileNameInput(sanitized);
    onUpdateDraft({ fileName: sanitized });
    setEditingFileName(false);
  };

  return (
    <main
      className={`relative flex h-full min-w-0 flex-1 flex-col transition-colors ${
        focusMode
          ? 'bg-[#FCFCFA] dark:bg-[#08080A]'
          : 'bg-white dark:bg-[#09090B]'
      }`}
    >
      {/* Distraction-Free Floating Controls */}
      {focusMode ? (
        <div className="flex items-center justify-between px-6 py-4 opacity-50 transition-opacity hover:opacity-100 focus-within:opacity-100">
          <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="font-mono">{draft.fileName}</span>
            {saveToast && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-blue-600 dark:text-blue-400">{saveToast}</span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleSpellCheck}
              className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                spellCheckEnabled
                  ? 'bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              Spell Check
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label="Toggle theme"
              className="rounded-md p-1.5 text-zinc-500 transition-colors hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onSaveToDisk}
              className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-800 hover:bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
            >
              <Save className="h-3.5 w-3.5" />
              Save .txt
            </button>
            <button
              type="button"
              onClick={onToggleFocusMode}
              className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              Exit Focus
            </button>
          </div>
        </div>
      ) : (
        /* Standard Workspace Toolbar */
        <div className="border-b border-zinc-200 px-4 py-2.5 dark:border-zinc-800 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Left: File name, folder, status */}
            <div className="flex min-w-0 flex-wrap items-center gap-2.5 text-xs text-zinc-500 dark:text-zinc-400">
              {editingFileName ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    commitFileName();
                  }}
                  className="flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={fileNameInput}
                    onChange={(e) => setFileNameInput(e.target.value)}
                    onBlur={commitFileName}
                    autoFocus
                    className="w-44 rounded border border-blue-500 bg-white px-2 py-0.5 font-mono text-xs text-zinc-900 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setFileNameInput(draft.fileName);
                    setEditingFileName(true);
                  }}
                  title="Click to rename .txt file"
                  className="font-mono text-xs text-zinc-700 underline decoration-zinc-300 decoration-dotted underline-offset-4 hover:text-blue-600 dark:text-zinc-300 dark:decoration-zinc-700 dark:hover:text-blue-400"
                >
                  {draft.fileName}
                </button>
              )}

              <span aria-hidden="true">·</span>

              <span className="inline-flex items-center gap-1">
                <Folder className="h-3 w-3 text-zinc-400" />
                <select
                  aria-label="Store in folder"
                  value={draft.folderId}
                  onChange={(e) => onMoveToFolder(e.target.value)}
                  className="bg-transparent font-medium text-zinc-700 hover:text-zinc-900 focus:outline-none dark:text-zinc-300 dark:hover:text-zinc-100"
                >
                  {folders.map((f) => (
                    <option key={f.id} value={f.id} className="bg-white dark:bg-zinc-900">
                      {f.name}
                    </option>
                  ))}
                </select>
              </span>

              <span aria-hidden="true">·</span>

              <select
                aria-label="Draft status"
                value={draft.status}
                onChange={(e) => onUpdateDraft({ status: e.target.value as DraftStatus })}
                className="bg-transparent font-medium text-zinc-700 hover:text-zinc-900 focus:outline-none dark:text-zinc-300 dark:hover:text-zinc-100"
              >
                <option value="draft" className="bg-white dark:bg-zinc-900">
                  Draft
                </option>
                <option value="revising" className="bg-white dark:bg-zinc-900">
                  Revising
                </option>
                <option value="final" className="bg-white dark:bg-zinc-900">
                  Final
                </option>
              </select>

              {saveToast && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-blue-600 dark:text-blue-400">
                    <Check className="h-3 w-3" />
                    {saveToast}
                  </span>
                </>
              )}
            </div>

            {/* Right: Typography, Spell Check, Meter, Theme, Export, Focus */}
            <div className="flex flex-wrap items-center gap-1.5">
              {/* Font Switcher */}
              <div className="hidden items-center rounded-md border border-zinc-200 bg-zinc-50 p-0.5 dark:border-zinc-800 dark:bg-zinc-900 sm:flex">
                {(['serif', 'sans', 'mono'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => onChangeFontStyle(f)}
                    className={`rounded px-2 py-1 text-[11px] font-medium capitalize transition-colors ${
                      fontStyle === f
                        ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-100'
                        : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onToggleScansion}
                title="Toggle syllable count & rhyme scheme gutter"
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  showScansion
                    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Meter</span>
              </button>

              <button
                type="button"
                onClick={onToggleSpellCheck}
                title="Toggle inline spell check"
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                  spellCheckEnabled
                    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300'
                    : 'border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100'
                }`}
              >
                <SpellCheck className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Spell</span>
              </button>

              <button
                type="button"
                onClick={onOpenCritique}
                title="Critique poem using June Jordan's checklist"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <ClipboardCheck className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Critique</span>
              </button>

              <button
                type="button"
                onClick={onOpenHistory}
                title="View revision & activity history"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <History className="h-3.5 w-3.5" />
                <span className="hidden md:inline">History</span>
                {revisionCount > 0 && (
                  <span className="font-mono text-[11px] tabular-nums text-zinc-400">
                    {revisionCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
                aria-label="Toggle theme"
                className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                {theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              </button>

              <button
                type="button"
                onClick={onOpenImportModal}
                title="Import poems from .txt, .md, or text"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Upload className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Import</span>
              </button>

              <button
                type="button"
                onClick={onSaveToDisk}
                title="Save as local .txt file"
                className="inline-flex items-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 hover:text-zinc-900 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                <Save className="h-3.5 w-3.5" />
                <span>Save .txt</span>
              </button>

              <button
                type="button"
                onClick={onDownloadTxt}
                title="Download .txt file"
                aria-label="Download .txt"
                className="rounded-md border border-zinc-200 bg-white p-1.5 text-zinc-600 transition-colors hover:bg-zinc-50 hover:text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
              >
                <Download className="h-3.5 w-3.5" />
              </button>

              <button
                type="button"
                onClick={onToggleFocusMode}
                title="Distraction-free writing mode (Ctrl+Shift+F)"
                className="inline-flex items-center gap-1.5 rounded-md bg-zinc-900 px-2.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-zinc-800 whitespace-nowrap dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Focus</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Contextual Quick Spell-Fix Bar (appears when cursor is inside a flagged word) */}
      {activeIssue && (
        <div className="border-b border-rose-200/70 bg-rose-50/70 px-4 py-2 dark:border-rose-900/50 dark:bg-rose-950/30 sm:px-6">
          <div className="mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-rose-700 dark:text-rose-300">
                “{activeIssue.word}”
              </span>
              {activeIssue.suggestions.length > 0 ? (
                <>
                  <span className="text-zinc-400">→</span>
                  {activeIssue.suggestions.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => onReplaceSpelling(activeIssue, sug)}
                      className="rounded border border-rose-200 bg-white px-2 py-0.5 font-medium text-zinc-900 transition-colors hover:border-blue-500 hover:text-blue-600 dark:border-rose-800/60 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:border-blue-400 dark:hover:text-blue-400"
                    >
                      {sug}
                    </button>
                  ))}
                </>
              ) : (
                <span className="text-zinc-500 dark:text-zinc-400">No suggestions</span>
              )}
            </div>
            <div className="flex items-center gap-3 text-[11px]">
              <button
                type="button"
                onClick={() => onIgnoreWord(activeIssue.cleanWord)}
                className="text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
              >
                Ignore
              </button>
              <button
                type="button"
                onClick={() => onAddToPersonalDict(activeIssue.cleanWord)}
                className="font-medium text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
              >
                + Dictionary
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Scrollable Manuscript Canvas */}
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-8 sm:py-12">
        <div className={`mx-auto w-full ${focusMode ? 'max-w-2xl' : 'max-w-3xl'}`}>
          {/* Poem Title Input */}
          <div className={showScansion ? 'sm:pl-16' : ''}>
            <input
              type="text"
              value={draft.title}
              onChange={(e) => onUpdateDraft({ title: e.target.value })}
              placeholder="Untitled Poem"
              className="w-full border-none bg-transparent font-serif text-3xl font-semibold tracking-tight text-zinc-900 placeholder:text-zinc-300 focus:outline-none dark:text-zinc-50 dark:placeholder:text-zinc-700 sm:text-4xl"
            />
            <div className="mt-2 mb-6 flex items-center justify-between border-b border-zinc-100 pb-3 dark:border-zinc-800/80">
              <p className="text-xs text-zinc-400 dark:text-zinc-500">
                Highlight or double-click any word to inspect rhymes &amp; synonyms
              </p>
              <button
                type="button"
                onClick={() => {
                  const el = textareaRef.current;
                  if (!el) return;
                  const pos = el.selectionStart ?? 0;
                  const left = draft.content.slice(0, pos).match(/[A-Za-z'’-]+$/)?.[0] ?? '';
                  const right = draft.content.slice(pos).match(/^[A-Za-z'’-]+/)?.[0] ?? '';
                  const word = (left + right).trim();
                  if (word) {
                    const start = pos - left.length;
                    const end = pos + right.length;
                    onHighlightLookupWord(word, { start, end }, true);
                  }
                }}
                className="hidden items-center gap-1 text-xs font-medium text-zinc-500 transition-colors hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400 sm:inline-flex"
              >
                <Sparkles className="h-3 w-3" />
                Lookup cursor word
              </button>
            </div>
          </div>

          {/* Gutter + Mirror + Textarea Stack */}
          <div className="flex items-start gap-4">
            {showScansion && (
              <div
                aria-hidden="true"
                className="hidden w-12 shrink-0 select-none pt-1 text-right font-mono text-[11px] tabular-nums sm:block"
              >
                {stats.lineAnalysis.map((line) => (
                  <div
                    key={line.lineNumber}
                    className="flex h-8 items-center justify-end gap-1.5 text-zinc-400 dark:text-zinc-600"
                  >
                    {line.syllables > 0 ? (
                      <>
                        <span className="text-zinc-500 dark:text-zinc-500">
                          {line.syllables}
                        </span>
                        <span
                          className={`w-3 text-center font-semibold ${
                            line.rhymeLabel
                              ? 'text-blue-600 dark:text-blue-400'
                              : 'text-transparent'
                          }`}
                        >
                          {line.rhymeLabel || '·'}
                        </span>
                      </>
                    ) : (
                      <span>&nbsp;</span>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Pixel-aligned Mirror Layer + Transparent-bg Textarea */}
            <div className="relative min-h-[420px] flex-1">
              <div
                aria-hidden="true"
                className={`pointer-events-none whitespace-pre-wrap break-words py-1 text-transparent select-none ${fontClass}`}
              >
                {mirrorSegments.map((seg, idx) =>
                  seg.issue ? (
                    <span
                      key={`${seg.issue.id}-${idx}`}
                      className={`spell-underline ${
                        activeIssue?.id === seg.issue.id ? 'spell-underline-active' : ''
                      }`}
                    >
                      {seg.text}
                    </span>
                  ) : (
                    <React.Fragment key={idx}>{seg.text}</React.Fragment>
                  )
                )}
              </div>

              <textarea
                ref={textareaRef}
                value={draft.content}
                onChange={(e) => {
                  onUpdateDraft({ content: e.target.value });
                  setCursorPos(e.target.selectionStart ?? 0);
                }}
                onSelect={handleSelectOrKeyUp}
                onKeyUp={handleSelectOrKeyUp}
                onClick={handleSelectOrKeyUp}
                onDoubleClick={handleDoubleClick}
                spellCheck={false}
                placeholder="Begin writing your verse..."
                className={`absolute inset-0 h-full w-full resize-none overflow-hidden border-none bg-transparent py-1 text-zinc-900 caret-blue-600 placeholder:text-zinc-300 focus:outline-none dark:text-zinc-100 dark:caret-blue-400 dark:placeholder:text-zinc-700 ${fontClass}`}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Quiet Editorial Status Footer */}
      <footer className="border-t border-zinc-200 px-4 py-2 text-xs text-zinc-500 dark:border-zinc-800 dark:text-zinc-400 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
            <span>{stats.nonEmptyLines} lines</span>
            <span aria-hidden="true">·</span>
            <span>{stats.words} words</span>
            <span aria-hidden="true">·</span>
            <span>{stats.totalSyllables} syllables</span>
            {spellCheckEnabled && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  className={
                    spellIssues.length > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-zinc-500 dark:text-zinc-400'
                  }
                >
                  {spellIssues.length === 0
                    ? 'Spelling clear'
                    : `${spellIssues.length} spelling ${spellIssues.length === 1 ? 'note' : 'notes'}`}
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-2 text-[11px] text-zinc-400 dark:text-zinc-500">
            <span>
              {draft.diskSynced ? 'Synced to local folder' : 'Saved locally · Export .txt anytime'}
            </span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenAbout}
              className="font-medium text-zinc-500 underline decoration-zinc-300 underline-offset-2 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:decoration-zinc-700 dark:hover:text-zinc-100"
            >
              About
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
};
