import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Edit3,
  FilePlus,
  FileText,
  Folder,
  FolderOpen,
  FolderPlus,
  HardDrive,
  Info,
  Pin,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { APP_META } from '../config/appMeta';
import type { PoemDraft, PoemFolder } from '../types/poetry';

interface DraftsSidebarProps {
  drafts: PoemDraft[];
  folders: PoemFolder[];
  activeDraftId: string;
  activeFolderId: string; // 'all' or folder id
  connectedDirName: string | null;
  dirNotice: string | null;
  onSelectDraft: (id: string) => void;
  onSelectFolder: (folderId: string) => void;
  onCreateDraft: (folderId?: string) => void;
  onDeleteDraft: (id: string) => void;
  onDuplicateDraft: (id: string) => void;
  onTogglePinDraft: (id: string) => void;
  onMoveDraftToFolder: (draftId: string, folderId: string) => void;
  onDownloadDraft: (draft: PoemDraft) => void;
  onDownloadFolderAnthology: (poems: PoemDraft[], label: string) => void;
  onCreateFolder: (name: string) => void;
  onRenameFolder: (folderId: string, newName: string) => void;
  onDeleteFolder: (folderId: string) => void;
  onImportFiles: (files: FileList) => void;
  onOpenImportModal: () => void;
  onConnectLocalFolder: () => void;
  onClearDirNotice: () => void;
  onOpenAbout: () => void;
  onCloseMobile?: () => void;
}

type SortBy = 'updated' | 'title' | 'lines';

export const DraftsSidebar: React.FC<DraftsSidebarProps> = ({
  drafts,
  folders,
  activeDraftId,
  activeFolderId,
  connectedDirName,
  dirNotice,
  onSelectDraft,
  onSelectFolder,
  onCreateDraft,
  onDeleteDraft,
  onDuplicateDraft,
  onTogglePinDraft,
  onMoveDraftToFolder,
  onDownloadDraft,
  onDownloadFolderAnthology,
  onCreateFolder,
  onRenameFolder,
  onDeleteFolder,
  onImportFiles,
  onOpenImportModal,
  onConnectLocalFolder,
  onClearDirNotice,
  onOpenAbout,
  onCloseMobile,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortBy>('updated');
  const [isAddingFolder, setIsAddingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [renamingFolderId, setRenamingFolderId] = useState<string | null>(null);
  const [renameFolderValue, setRenameFolderValue] = useState('');
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const folderCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of drafts) {
      map.set(d.folderId, (map.get(d.folderId) ?? 0) + 1);
    }
    return map;
  }, [drafts]);

  const filteredDrafts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = drafts.filter((d) => {
      if (activeFolderId !== 'all' && d.folderId !== activeFolderId) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.fileName.toLowerCase().includes(q) ||
        d.content.toLowerCase().includes(q)
      );
    });

    return list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'lines') {
        const aLines = a.content.split('\n').filter((l) => l.trim()).length;
        const bLines = b.content.split('\n').filter((l) => l.trim()).length;
        return bLines - aLines;
      }
      return b.updatedAt - a.updatedAt;
    });
  }, [drafts, activeFolderId, searchQuery, sortBy]);

  const activeFolderLabel =
    activeFolderId === 'all'
      ? 'All Drafts'
      : folders.find((f) => f.id === activeFolderId)?.name ?? 'Drafts';

  const handleAddFolderSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newFolderName.trim();
    if (trimmed) {
      onCreateFolder(trimmed);
      setNewFolderName('');
      setIsAddingFolder(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      onImportFiles(e.dataTransfer.files);
    }
  };

  const statusLabel = (status: PoemDraft['status']) => {
    if (status === 'final') return 'Final';
    if (status === 'revising') return 'Revising';
    return 'Draft';
  };

  const formatDateShort = (ts: number) => {
    const d = new Date(ts);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  };

  return (
    <aside
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={() => setIsDraggingOver(false)}
      onDrop={handleDrop}
      className={`flex h-full w-full flex-col border-r border-zinc-200 bg-zinc-50/80 text-zinc-900 transition-colors dark:border-zinc-800 dark:bg-[#111114] dark:text-zinc-100 ${
        isDraggingOver ? 'ring-2 ring-inset ring-blue-600 dark:ring-blue-500' : ''
      }`}
    >
      {/* Mobile close bar */}
      {onCloseMobile && (
        <div className="flex items-center justify-between border-b border-zinc-200 px-4 py-3 dark:border-zinc-800 lg:hidden">
          <span className="text-sm font-semibold">Manuscripts &amp; Folders</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="rounded-md p-1.5 text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Local Files & Sync Controls */}
      <div className="border-b border-zinc-200 p-3.5 dark:border-zinc-800">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-semibold tracking-tight text-zinc-500 dark:text-zinc-400">
            Local .txt Workspace
          </span>
          <button
            type="button"
            onClick={() => onCreateDraft()}
            className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 dark:bg-blue-500 dark:hover:bg-blue-600"
          >
            <FilePlus className="h-3.5 w-3.5" />
            New File
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onOpenImportModal}
            title="Import .txt, .md, or pasted poems"
            className="inline-flex items-center justify-center gap-1.5 rounded-md border border-zinc-200 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:bg-zinc-100 whitespace-nowrap dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800"
          >
            <Upload className="h-3.5 w-3.5 text-zinc-500 dark:text-zinc-400" />
            Import
          </button>
          <button
            type="button"
            onClick={onConnectLocalFolder}
            title="Connect a folder on your device to sync .txt files directly"
            className={`inline-flex items-center justify-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              connectedDirName
                ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-900/60 dark:bg-blue-950/50 dark:text-blue-300'
                : 'border-zinc-200 bg-white text-zinc-700 hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200 dark:hover:bg-zinc-800'
            }`}
          >
            <HardDrive className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">
              {connectedDirName ? connectedDirName : 'Link Folder'}
            </span>
          </button>
        </div>

        {dirNotice && (
          <div className="mt-2.5 flex items-start justify-between gap-2 rounded-md border border-zinc-200 bg-white p-2 text-xs text-zinc-600 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-300">
            <span className="leading-snug">{dirNotice}</span>
            <button
              type="button"
              onClick={onClearDirNotice}
              aria-label="Dismiss notice"
              className="shrink-0 rounded p-0.5 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* Folders Section */}
      <div className="border-b border-zinc-200 px-3 py-3 dark:border-zinc-800">
        <div className="mb-1.5 flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            Folders
          </span>
          <button
            type="button"
            onClick={() => setIsAddingFolder((v) => !v)}
            aria-label="Create folder"
            className="rounded p-1 text-zinc-500 transition-colors hover:bg-zinc-200/70 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
          >
            <FolderPlus className="h-3.5 w-3.5" />
          </button>
        </div>

        {isAddingFolder && (
          <form onSubmit={handleAddFolderSubmit} className="mb-2 flex items-center gap-1.5 px-1">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name..."
              autoFocus
              className="min-w-0 flex-1 rounded-md border border-zinc-300 bg-white px-2.5 py-1 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-500"
            />
            <button
              type="submit"
              aria-label="Save folder"
              className="rounded-md bg-zinc-900 p-1.5 text-white hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
            >
              <Check className="h-3 w-3" />
            </button>
          </form>
        )}

        <div className="space-y-0.5">
          <button
            type="button"
            onClick={() => onSelectFolder('all')}
            className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors ${
              activeFolderId === 'all'
                ? 'bg-zinc-200/80 font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50'
                : 'text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200'
            }`}
          >
            <span className="flex items-center gap-2 truncate">
              <FolderOpen className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">All Manuscripts</span>
            </span>
            <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {drafts.length}
            </span>
          </button>

          {folders.map((folder) => {
            const count = folderCounts.get(folder.id) ?? 0;
            const isActive = activeFolderId === folder.id;
            const canDelete = folders.length > 1 && folder.id !== 'folder-notebooks';
            const isRenaming = renamingFolderId === folder.id;
            const isDropTarget = dragOverFolderId === folder.id;

            return (
              <div
                key={folder.id}
                onDragOver={(e) => {
                  if (e.dataTransfer.types.includes('application/x-conza-draft')) {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverFolderId(folder.id);
                  }
                }}
                onDragLeave={() => {
                  if (dragOverFolderId === folder.id) setDragOverFolderId(null);
                }}
                onDrop={(e) => {
                  const draggedDraftId = e.dataTransfer.getData('application/x-conza-draft');
                  if (draggedDraftId) {
                    e.preventDefault();
                    e.stopPropagation();
                    setDragOverFolderId(null);
                    onMoveDraftToFolder(draggedDraftId, folder.id);
                  }
                }}
                className={`group flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs transition-colors ${
                  isDropTarget
                    ? 'bg-blue-50 text-blue-700 ring-1 ring-blue-500 dark:bg-blue-950/60 dark:text-blue-300'
                    : isActive
                      ? 'bg-zinc-200/80 font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50'
                      : 'text-zinc-600 hover:bg-zinc-200/50 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/60 dark:hover:text-zinc-200'
                }`}
              >
                {isRenaming ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const trimmed = renameFolderValue.trim();
                      if (trimmed) onRenameFolder(folder.id, trimmed);
                      setRenamingFolderId(null);
                    }}
                    className="flex flex-1 items-center gap-1"
                  >
                    <input
                      type="text"
                      value={renameFolderValue}
                      onChange={(e) => setRenameFolderValue(e.target.value)}
                      onBlur={() => {
                        const trimmed = renameFolderValue.trim();
                        if (trimmed) onRenameFolder(folder.id, trimmed);
                        setRenamingFolderId(null);
                      }}
                      autoFocus
                      className="min-w-0 flex-1 rounded border border-blue-500 bg-white px-1.5 py-0.5 text-xs text-zinc-900 focus:outline-none dark:bg-zinc-900 dark:text-zinc-100"
                    />
                  </form>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onSelectFolder(folder.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 text-left"
                    >
                      <Folder className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{folder.name}</span>
                    </button>
                    <div className="flex items-center gap-1 pl-1">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectFolder(folder.id);
                          onCreateDraft(folder.id);
                        }}
                        title={`New poem in ${folder.name}`}
                        className="hidden rounded p-0.5 text-zinc-400 hover:text-blue-600 group-hover:inline-flex dark:hover:text-blue-400"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setRenamingFolderId(folder.id);
                          setRenameFolderValue(folder.name);
                        }}
                        title="Rename folder"
                        className="hidden rounded p-0.5 text-zinc-400 hover:text-zinc-800 group-hover:inline-flex dark:hover:text-zinc-200"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      {canDelete && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFolder(folder.id);
                          }}
                          title="Delete folder (moves drafts to Notebooks)"
                          className="hidden rounded p-0.5 text-zinc-400 hover:text-rose-600 group-hover:inline-flex dark:hover:text-rose-400"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      )}
                      <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                        {count}
                      </span>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Search & Sort Controls */}
      <div className="border-b border-zinc-200 px-3.5 py-2.5 dark:border-zinc-800">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter poems or .txt files..."
            className="w-full rounded-md border border-zinc-200 bg-white py-1.5 pl-8 pr-7 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-blue-600 focus:outline-none dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100 dark:focus:border-blue-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-1">
            <span>Sort:</span>
            <select
              aria-label="Sort drafts"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              className="bg-transparent font-medium text-zinc-700 focus:outline-none dark:text-zinc-300"
            >
              <option value="updated" className="bg-white dark:bg-zinc-900">
                Recent
              </option>
              <option value="title" className="bg-white dark:bg-zinc-900">
                Title
              </option>
              <option value="lines" className="bg-white dark:bg-zinc-900">
                Length
              </option>
            </select>
          </div>
          {filteredDrafts.length > 0 && (
            <button
              type="button"
              onClick={() => onDownloadFolderAnthology(filteredDrafts, activeFolderLabel)}
              className="inline-flex items-center gap-1 font-medium text-zinc-600 transition-colors hover:text-blue-600 dark:text-zinc-400 dark:hover:text-blue-400"
            >
              <Download className="h-3 w-3" />
              Export All .txt
            </button>
          )}
        </div>
      </div>

      {/* Drafts List */}
      <div className="flex-1 overflow-y-auto px-2.5 py-2">
        {filteredDrafts.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <FileText className="mx-auto mb-2 h-6 w-6 text-zinc-400 dark:text-zinc-600" />
            <p className="text-xs font-medium text-zinc-600 dark:text-zinc-300">
              {searchQuery ? 'No matching drafts found' : 'This folder is empty'}
            </p>
            <p className="mt-1 text-[11px] text-zinc-500 dark:text-zinc-400">
              Create a new poem or drop .txt files here.
            </p>
          </div>
        ) : (
          <div className="space-y-1">
            {filteredDrafts.map((draft) => {
              const isSelected = draft.id === activeDraftId;
              const lineCount = draft.content
                .split('\n')
                .filter((l) => l.trim().length > 0).length;
              const firstLine =
                draft.content
                  .split('\n')
                  .map((l) => l.trim())
                  .find((l) => l.length > 0) ?? 'Empty manuscript';

              return (
                <div
                  key={draft.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('application/x-conza-draft', draft.id);
                    e.dataTransfer.effectAllowed = 'move';
                  }}
                  className={`group relative rounded-lg border transition-colors ${
                    isSelected
                      ? 'border-zinc-300 bg-white shadow-xs dark:border-zinc-700 dark:bg-zinc-900'
                      : 'border-transparent hover:border-zinc-200 hover:bg-white/60 dark:hover:border-zinc-800 dark:hover:bg-zinc-900/50'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectDraft(draft.id);
                      onCloseMobile?.();
                    }}
                    className="w-full px-3 py-2.5 text-left"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold text-zinc-900 dark:text-zinc-100">
                        {draft.title || 'Untitled Poem'}
                      </span>
                      {draft.pinned && (
                        <Pin className="h-3 w-3 shrink-0 text-blue-600 dark:text-blue-400" />
                      )}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-500 dark:text-zinc-400">
                      {firstLine}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <span className="truncate font-mono">{draft.fileName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0">{statusLabel(draft.status)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0 tabular-nums">{lineCount}L</span>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0">{formatDateShort(draft.updatedAt)}</span>
                    </div>
                  </button>

                  {/* Quick Hover Actions + Folder Move */}
                  <div className="flex items-center justify-between gap-1 border-t border-zinc-100 px-2.5 py-1 opacity-100 transition-opacity dark:border-zinc-800/80 lg:opacity-0 lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                    <select
                      aria-label={`Folder for ${draft.title}`}
                      value={draft.folderId}
                      onChange={(e) => onMoveDraftToFolder(draft.id, e.target.value)}
                      className="max-w-[115px] truncate bg-transparent text-[11px] text-zinc-500 hover:text-zinc-900 focus:outline-none dark:text-zinc-400 dark:hover:text-zinc-200"
                    >
                      {folders.map((f) => (
                        <option key={f.id} value={f.id} className="bg-white dark:bg-zinc-900">
                          {f.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onTogglePinDraft(draft.id)}
                        title={draft.pinned ? 'Unpin draft' : 'Pin draft'}
                        className={`rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 ${
                          draft.pinned ? 'text-blue-600 dark:text-blue-400' : ''
                        }`}
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                    <button
                      type="button"
                      onClick={() => onDownloadDraft(draft)}
                      title={`Download ${draft.fileName}`}
                      className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <Download className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDuplicateDraft(draft.id)}
                      title="Duplicate draft"
                      className="rounded p-1 text-zinc-400 transition-colors hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                    >
                      <Copy className="h-3 w-3" />
                    </button>
                    {confirmDeleteId === draft.id ? (
                      <div className="ml-auto flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDraft(draft.id);
                            setConfirmDeleteId(null);
                          }}
                          className="rounded bg-rose-600 px-1.5 py-0.5 text-[11px] font-medium text-white hover:bg-rose-700"
                        >
                          Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="rounded px-1.5 py-0.5 text-[11px] text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(draft.id)}
                        title="Delete draft"
                        className="rounded p-1 text-zinc-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Sidebar About Footer */}
      <div className="border-t border-zinc-200 px-3.5 py-2 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => {
            onOpenAbout();
            onCloseMobile?.();
          }}
          className="flex w-full items-center justify-between text-xs text-zinc-500 transition-colors hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100"
        >
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Info className="h-3.5 w-3.5" />
            About {APP_META.name}
          </span>
          <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
            v{APP_META.version}
          </span>
        </button>
      </div>
    </aside>
  );
};
