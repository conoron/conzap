import React, { useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Folder, Trash2, Upload, X } from 'lucide-react';
import { parseTextToPoems } from '../services/localFiles';
import type { PoemDraft, PoemFolder } from '../types/poetry';

interface QueuedImportFile {
  id: string;
  name: string;
  text: string;
}

interface ImportModalProps {
  isOpen: boolean;
  folders: PoemFolder[];
  defaultFolderId: string;
  onClose: () => void;
  onConfirmImport: (poems: PoemDraft[], targetFolderId: string) => void;
}

export const ImportModal: React.FC<ImportModalProps> = ({
  isOpen,
  folders,
  defaultFolderId,
  onClose,
  onConfirmImport,
}) => {
  const [mode, setMode] = useState<'files' | 'paste'>('files');
  const [targetFolderId, setTargetFolderId] = useState<string>(defaultFolderId);
  const [splitAnthology, setSplitAnthology] = useState<boolean>(true);
  const [queuedFiles, setQueuedFiles] = useState<QueuedImportFile[]>([]);
  const [pastedTitle, setPastedTitle] = useState('');
  const [pastedText, setPastedText] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTargetFolderId(
        defaultFolderId !== 'all'
          ? defaultFolderId
          : folders[0]?.id ?? 'folder-notebooks'
      );
      setErrorMsg(null);
    }
  }, [isOpen, defaultFolderId, folders]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const parsedPreview = useMemo(() => {
    if (mode === 'files') {
      const all: PoemDraft[] = [];
      for (const f of queuedFiles) {
        all.push(...parseTextToPoems(f.name, f.text, targetFolderId, splitAnthology));
      }
      return all;
    }
    if (!pastedText.trim()) return [];
    if (splitAnthology && !pastedTitle.trim()) {
      return parseTextToPoems('imported-poem.txt', pastedText, targetFolderId, true);
    }
    const baseName = pastedTitle.trim() ? `${pastedTitle.trim()}.txt` : 'imported-poem.txt';
    const items = parseTextToPoems(baseName, pastedText, targetFolderId, false);
    if (pastedTitle.trim() && items[0]) {
      items[0].title = pastedTitle.trim();
    }
    return items;
  }, [mode, queuedFiles, pastedText, pastedTitle, targetFolderId, splitAnthology]);

  if (!isOpen) return null;

  const ingestFileList = async (fileList: FileList) => {
    setErrorMsg(null);
    const added: QueuedImportFile[] = [];
    let skippedCount = 0;

    for (const file of Array.from(fileList)) {
      const isSupportedExt = /\.(txt|text|md|markdown)$/i.test(file.name);
      const isTextMime = !file.type || file.type.startsWith('text/');
      if (!isSupportedExt && !isTextMime) {
        skippedCount += 1;
        continue;
      }
      const text = await file.text();
      added.push({
        id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        text,
      });
    }

    if (skippedCount > 0) {
      setErrorMsg(
        `Skipped ${skippedCount} unsupported ${skippedCount === 1 ? 'file' : 'files'}. Import .txt or .md text files.`
      );
    }

    if (added.length > 0) {
      setQueuedFiles((prev) => [...prev, ...added]);
    }
  };

  const handleImportSubmit = () => {
    if (parsedPreview.length === 0) return;
    onConfirmImport(parsedPreview, targetFolderId);
    setQueuedFiles([]);
    setPastedTitle('');
    setPastedText('');
    setErrorMsg(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="import-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-zinc-200 bg-white text-zinc-900 shadow-xl dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100"
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 px-5 py-3.5 dark:border-zinc-800">
          <div>
            <h2 id="import-modal-title" className="text-sm font-semibold">
              Import Poems
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Add local .txt or .md files, or paste verse directly into a folder.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close import dialog"
            className="rounded-md p-1.5 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher & Destination Folder */}
        <div className="border-b border-zinc-200 px-5 py-3 dark:border-zinc-800">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 rounded-lg bg-zinc-100 p-1 dark:bg-zinc-900">
              <button
                type="button"
                onClick={() => setMode('files')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  mode === 'files'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                From Files
              </button>
              <button
                type="button"
                onClick={() => setMode('paste')}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors ${
                  mode === 'paste'
                    ? 'bg-white text-zinc-900 shadow-xs dark:bg-zinc-800 dark:text-zinc-50'
                    : 'text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-200'
                }`}
              >
                Paste Text
              </button>
            </div>

            <label className="flex items-center gap-1.5 text-xs text-zinc-600 dark:text-zinc-400">
              <Folder className="h-3.5 w-3.5 text-zinc-400" />
              <span>Folder:</span>
              <select
                value={targetFolderId}
                onChange={(e) => setTargetFolderId(e.target.value)}
                className="rounded-md border border-zinc-200 bg-white px-2 py-1 text-xs font-medium text-zinc-800 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
              >
                {folders.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {mode === 'files' ? (
            <>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                    ingestFileList(e.dataTransfer.files);
                  }
                }}
                className={`flex flex-col items-center justify-center rounded-lg border border-dashed px-4 py-7 text-center transition-colors ${
                  isDragging
                    ? 'border-blue-600 bg-blue-50/50 dark:border-blue-500 dark:bg-blue-950/30'
                    : 'border-zinc-300 bg-zinc-50/60 dark:border-zinc-700 dark:bg-zinc-900/40'
                }`}
              >
                <Upload className="mb-2 h-5 w-5 text-zinc-400" />
                <p className="text-xs font-medium text-zinc-700 dark:text-zinc-200">
                  Drag and drop .txt or .md files here
                </p>
                <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                  Supports single poems and multi-poem anthology files
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-3 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-800 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-700"
                >
                  Choose Files
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".txt,.text,.md,.markdown,text/plain,text/markdown"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      ingestFileList(e.target.files);
                      e.target.value = '';
                    }
                  }}
                />
              </div>

              {queuedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                    <span>Selected files ({queuedFiles.length})</span>
                    <button
                      type="button"
                      onClick={() => setQueuedFiles([])}
                      className="text-[11px] hover:text-rose-600 dark:hover:text-rose-400"
                    >
                      Clear all
                    </button>
                  </div>
                  <div className="max-h-40 space-y-1.5 overflow-y-auto">
                    {queuedFiles.map((f) => {
                      const count = parseTextToPoems(
                        f.name,
                        f.text,
                        targetFolderId,
                        splitAnthology
                      ).length;
                      return (
                        <div
                          key={f.id}
                          className="flex items-center justify-between gap-2 rounded-md border border-zinc-200 bg-white px-3 py-2 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
                            <span className="truncate font-mono text-zinc-800 dark:text-zinc-200">
                              {f.name}
                            </span>
                            {count > 1 && (
                              <span className="shrink-0 text-[11px] text-blue-600 dark:text-blue-400">
                                ({count} poems)
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              setQueuedFiles((prev) => prev.filter((item) => item.id !== f.id))
                            }
                            aria-label={`Remove ${f.name}`}
                            className="rounded p-1 text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Poem Title (optional)
                </label>
                <input
                  type="text"
                  value={pastedTitle}
                  onChange={(e) => setPastedTitle(e.target.value)}
                  placeholder="Leave blank to detect from first line"
                  className="w-full rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-zinc-700 dark:text-zinc-300">
                  Poem Text
                </label>
                <textarea
                  rows={8}
                  value={pastedText}
                  onChange={(e) => setPastedText(e.target.value)}
                  placeholder="Paste your poem or manuscript text here..."
                  className="w-full resize-y rounded-md border border-zinc-200 bg-white px-3 py-2 font-serif text-sm leading-relaxed text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100"
                />
              </div>
            </div>
          )}

          <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-zinc-400">
            <input
              type="checkbox"
              checked={splitAnthology}
              onChange={(e) => setSplitAnthology(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-zinc-300 text-blue-600 focus:ring-blue-500 dark:border-zinc-700"
            />
            <span>Split anthology files separated by long dividers (———) into individual poems</span>
          </label>

          {errorMsg && (
            <p className="rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300">
              {errorMsg}
            </p>
          )}
        </div>

        {/* Modal Footer */}
        <div className="flex items-center justify-between border-t border-zinc-200 px-5 py-3 dark:border-zinc-800">
          <span className="text-xs text-zinc-500 dark:text-zinc-400">
            {parsedPreview.length === 0
              ? 'Ready to import'
              : `${parsedPreview.length} ${parsedPreview.length === 1 ? 'poem' : 'poems'} ready`}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-300 dark:hover:bg-zinc-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={parsedPreview.length === 0}
              onClick={handleImportSubmit}
              className="rounded-md bg-blue-600 px-3.5 py-1.5 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              Import {parsedPreview.length > 1 ? `(${parsedPreview.length})` : ''}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
