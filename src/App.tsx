import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AboutModal } from './components/AboutModal';
import { DraftsSidebar } from './components/DraftsSidebar';
import { ImportModal } from './components/ImportModal';
import { PasswordVault } from './components/PasswordVault';
import { PoetryEditor } from './components/PoetryEditor';
import { ToolsPanel, type ToolsTab } from './components/ToolsPanel';
import {
  checkSpelling,
  findRhymes,
  initLexicon,
  isLexiconReady,
} from './services/lexiconEngine';
import {
  connectLocalDirectory,
  downloadCollectionAsTxt,
  downloadPoemAsTxt,
  loadCritiquesFromStorage,
  loadHistoryFromStorage,
  loadWorkspaceFromStorage,
  parseTextToPoems,
  sanitizeFileName,
  saveActivityToStorage,
  saveCritiquesToStorage,
  saveDraftsToStorage,
  saveFoldersToStorage,
  savePersonalDictToStorage,
  savePoemToLocalFile,
  savePreferencesToStorage,
  saveRevisionsToStorage,
  writePoemToDirectory,
  type DirectoryHandleLike,
} from './services/localFiles';
import {
  lookupLocalSynonyms,
  lookupSynonymsEnhanced,
  type SynonymLookupResult,
} from './services/synonymEngine';
import type {
  ActivityHistoryEntry,
  EditorFontStyle,
  PoemCritiqueData,
  PoemDraft,
  PoemFolder,
  PoemRevision,
  SpellIssue,
} from './types/poetry';

export default function App() {
  const initial = useMemo(() => loadWorkspaceFromStorage(), []);
  const initialHistory = useMemo(() => loadHistoryFromStorage(), []);

  const [drafts, setDrafts] = useState<PoemDraft[]>(initial.drafts);
  const [folders, setFolders] = useState<PoemFolder[]>(initial.folders);
  const [revisions, setRevisions] = useState<PoemRevision[]>(initialHistory.revisions);
  const [activityHistory, setActivityHistory] = useState<ActivityHistoryEntry[]>(
    initialHistory.activity
  );
  const [critiquesByPoem, setCritiquesByPoem] = useState<
    Record<string, PoemCritiqueData>
  >(() => loadCritiquesFromStorage());
  const [activeDraftId, setActiveDraftId] = useState<string>(
    initial.drafts[0]?.id ?? ''
  );
  const [activeFolderId, setActiveFolderId] = useState<string>('all');

  const [theme, setTheme] = useState<'light' | 'dark'>(initial.theme);
  const [fontStyle, setFontStyle] = useState<EditorFontStyle>(initial.fontStyle);
  const [focusMode, setFocusMode] = useState(false);
  const [activeWorkspace, setActiveWorkspace] = useState<'editor' | 'vault'>('editor');

  const [showLeftSidebar, setShowLeftSidebar] = useState(true);
  const [showRightSidebar, setShowRightSidebar] = useState(true);
  const [mobileDrawer, setMobileDrawer] = useState<'none' | 'left' | 'right'>('none');
  const [toolsTab, setToolsTab] = useState<ToolsTab>('word');

  const [spellCheckEnabled, setSpellCheckEnabled] = useState(true);
  const [showScansion, setShowScansion] = useState(true);
  const [personalDict, setPersonalDict] = useState<string[]>(initial.personalDict);
  const [ignoredWords, setIgnoredWords] = useState<string[]>([]);

  const [lexiconReady, setLexiconReady] = useState<boolean>(() => isLexiconReady());
  const [lookupQuery, setLookupQuery] = useState<string>('shadow');
  const [autoLookupOnSelect, setAutoLookupOnSelect] = useState<boolean>(true);
  const [synonymResult, setSynonymResult] = useState<SynonymLookupResult | null>(() =>
    lookupLocalSynonyms('shadow')
  );
  const [isLoadingSynonyms, setIsLoadingSynonyms] = useState(false);
  const [selectionRange, setSelectionRange] = useState<{ start: number; end: number }>({
    start: 0,
    end: 0,
  });

  const [connectedDir, setConnectedDir] = useState<DirectoryHandleLike | null>(null);
  const [dirNotice, setDirNotice] = useState<string | null>(null);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showAboutModal, setShowAboutModal] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePreferencesToStorage(theme, fontStyle);
  }, [theme, fontStyle]);

  // Load offline CMU & English dictionary asynchronously
  useEffect(() => {
    let active = true;
    initLexicon().then(() => {
      if (active) setLexiconReady(true);
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist drafts, folders, personal dictionary
  useEffect(() => {
    saveDraftsToStorage(drafts);
  }, [drafts]);

  useEffect(() => {
    saveFoldersToStorage(folders);
  }, [folders]);

  useEffect(() => {
    savePersonalDictToStorage(personalDict);
  }, [personalDict]);

  useEffect(() => {
    saveRevisionsToStorage(revisions);
  }, [revisions]);

  useEffect(() => {
    saveActivityToStorage(activityHistory);
  }, [activityHistory]);

  useEffect(() => {
    saveCritiquesToStorage(critiquesByPoem);
  }, [critiquesByPoem]);

  // Active draft resolution
  const activeDraft = useMemo(
    () => drafts.find((d) => d.id === activeDraftId) ?? drafts[0] ?? null,
    [drafts, activeDraftId]
  );

  const activePoemRevisions = useMemo(() => {
    if (!activeDraft) return [];
    return revisions
      .filter((r) => r.poemId === activeDraft.id)
      .sort((a, b) => b.savedAt - a.savedAt);
  }, [revisions, activeDraft]);

  const activeCritiqueData = useMemo<PoemCritiqueData>(() => {
    if (!activeDraft) {
      return { checkedIds: [], notes: {}, updatedAt: 0 };
    }
    return (
      critiquesByPoem[activeDraft.id] ?? {
        checkedIds: [],
        notes: {},
        updatedAt: 0,
      }
    );
  }, [activeDraft, critiquesByPoem]);

  // Run spell checker on active draft
  const spellIssues = useMemo(() => {
    if (!activeDraft || !lexiconReady || !spellCheckEnabled) return [];
    return checkSpelling(activeDraft.content, personalDict, ignoredWords);
  }, [activeDraft, lexiconReady, spellCheckEnabled, personalDict, ignoredWords]);

  // Run phonetic rhyme lookup
  const rhymeResult = useMemo(() => {
    if (!lexiconReady || !lookupQuery.trim()) return null;
    return findRhymes(lookupQuery);
  }, [lexiconReady, lookupQuery]);

  // Run synonym & evocative vocabulary lookup (local instant + Datamuse enrichment)
  useEffect(() => {
    const trimmed = lookupQuery.trim();
    if (!trimmed) {
      setSynonymResult(null);
      setIsLoadingSynonyms(false);
      return;
    }

    setSynonymResult(lookupLocalSynonyms(trimmed));
    const controller = new AbortController();
    setIsLoadingSynonyms(true);

    const timer = setTimeout(() => {
      lookupSynonymsEnhanced(trimmed, controller.signal)
        .then((res) => {
          if (!controller.signal.aborted) {
            setSynonymResult(res);
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setIsLoadingSynonyms(false);
          }
        });
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [lookupQuery]);

  const showTemporaryToast = useCallback((msg: string) => {
    setSaveToast(msg);
    setTimeout(() => {
      setSaveToast((curr) => (curr === msg ? null : curr));
    }, 2200);
  }, []);

  const recordActivity = useCallback(
    (
      poemId: string,
      poemTitle: string,
      action: ActivityHistoryEntry['action'],
      detail: string
    ) => {
      const entry: ActivityHistoryEntry = {
        id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        poemId,
        poemTitle: poemTitle || 'Untitled Poem',
        action,
        detail,
        timestamp: Date.now(),
      };
      setActivityHistory((prev) => [entry, ...prev].slice(0, 120));
    },
    []
  );

  const savePoemSnapshot = useCallback(
    (
      poem: Pick<PoemDraft, 'id' | 'title' | 'content'>,
      kind: PoemRevision['kind'],
      note?: string
    ): boolean => {
      if (!poem.content.trim() && !poem.title.trim()) return false;
      let saved = false;
      setRevisions((prev) => {
        const forPoem = prev
          .filter((r) => r.poemId === poem.id)
          .sort((a, b) => b.savedAt - a.savedAt);
        const latest = forPoem[0];
        if (
          kind === 'auto' &&
          latest &&
          latest.title === poem.title &&
          latest.content === poem.content
        ) {
          return prev;
        }
        if (
          kind === 'manual' &&
          !note &&
          latest &&
          latest.title === poem.title &&
          latest.content === poem.content
        ) {
          return prev;
        }
        saved = true;
        const snap: PoemRevision = {
          id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          poemId: poem.id,
          title: poem.title,
          content: poem.content,
          savedAt: Date.now(),
          kind,
          note,
        };
        const others = prev.filter((r) => r.poemId !== poem.id);
        const updatedForPoem = [snap, ...forPoem].slice(0, 40);
        return [...updatedForPoem, ...others];
      });
      return saved;
    },
    []
  );

  // Auto-save revision snapshot 8s after editing pauses
  useEffect(() => {
    if (!activeDraft || !activeDraft.content.trim()) return;
    const snapshotTarget = {
      id: activeDraft.id,
      title: activeDraft.title,
      content: activeDraft.content,
    };
    const timer = window.setTimeout(() => {
      savePoemSnapshot(snapshotTarget, 'auto');
    }, 8000);
    return () => window.clearTimeout(timer);
  }, [activeDraft?.id, activeDraft?.title, activeDraft?.content, savePoemSnapshot]);

  const handleUpdateDraft = useCallback(
    (patch: Partial<PoemDraft>) => {
      if (!activeDraft) return;
      const updatedTime = Date.now();
      let updatedPoem: PoemDraft | null = null;

      setDrafts((prev) =>
        prev.map((d) => {
          if (d.id !== activeDraft.id) return d;
          const nextTitle = patch.title !== undefined ? patch.title : d.title;
          const shouldAutoSlug =
            patch.title !== undefined &&
            patch.fileName === undefined &&
            (d.fileName === sanitizeFileName(d.title) || d.fileName === 'untitled-poem.txt');
          const nextFileName =
            patch.fileName !== undefined
              ? patch.fileName
              : shouldAutoSlug
                ? sanitizeFileName(nextTitle)
                : d.fileName;

          updatedPoem = {
            ...d,
            ...patch,
            fileName: nextFileName,
            updatedAt: updatedTime,
          };
          return updatedPoem;
        })
      );

      if (connectedDir && updatedPoem) {
        const targetFolderName = folders.find(
          (f) => f.id === (updatedPoem as PoemDraft).folderId
        )?.name;
        writePoemToDirectory(connectedDir, updatedPoem, targetFolderName);
      }
    },
    [activeDraft, connectedDir, folders]
  );

  const handleCreateDraft = useCallback(
    (targetFolderId?: string) => {
      const folderToUse =
        targetFolderId && targetFolderId !== 'all'
          ? targetFolderId
          : activeFolderId !== 'all'
            ? activeFolderId
            : folders[0]?.id ?? 'folder-notebooks';
      const now = Date.now();
      const newDraft: PoemDraft = {
        id: `poem-${now}-${Math.random().toString(36).slice(2, 6)}`,
        title: 'Untitled Poem',
        fileName: 'untitled-poem.txt',
        content: '',
        folderId: folderToUse,
        status: 'draft',
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      setDrafts((prev) => [newDraft, ...prev]);
      setActiveDraftId(newDraft.id);
      setActiveWorkspace('editor');
      setMobileDrawer('none');
      const folderName = folders.find((f) => f.id === folderToUse)?.name ?? 'Notebooks';
      recordActivity(newDraft.id, newDraft.title, 'created', `Created in ${folderName}`);
      setTimeout(() => textareaRef.current?.focus(), 40);
    },
    [activeFolderId, folders, recordActivity]
  );

  const handleDeleteDraft = useCallback(
    (id: string) => {
      setDrafts((prev) => {
        const remaining = prev.filter((d) => d.id !== id);
        if (remaining.length === 0) {
          const now = Date.now();
          const blank: PoemDraft = {
            id: `poem-${now}`,
            title: 'Untitled Poem',
            fileName: 'untitled-poem.txt',
            content: '',
            folderId: folders[0]?.id ?? 'folder-notebooks',
            status: 'draft',
            pinned: false,
            createdAt: now,
            updatedAt: now,
          };
          setActiveDraftId(blank.id);
          return [blank];
        }
        if (id === activeDraftId) {
          setActiveDraftId(remaining[0].id);
        }
        return remaining;
      });
    },
    [activeDraftId, folders]
  );

  const handleDuplicateDraft = useCallback(
    (id: string) => {
      const orig = drafts.find((d) => d.id === id);
      if (!orig) return;
      const now = Date.now();
      const copyTitle = `${orig.title || 'Untitled'} (Draft 2)`;
      const copy: PoemDraft = {
        ...orig,
        id: `poem-${now}`,
        title: copyTitle,
        fileName: sanitizeFileName(copyTitle),
        pinned: false,
        diskSynced: false,
        createdAt: now,
        updatedAt: now,
      };
      setDrafts((prev) => [copy, ...prev]);
      setActiveDraftId(copy.id);
    },
    [drafts]
  );

  const handleTogglePinDraft = useCallback((id: string) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === id ? { ...d, pinned: !d.pinned } : d))
    );
  }, []);

  const handleCreateFolder = useCallback((name: string) => {
    const folder: PoemFolder = {
      id: `folder-${Date.now()}`,
      name,
      createdAt: Date.now(),
    };
    setFolders((prev) => [...prev, folder]);
    setActiveFolderId(folder.id);
  }, []);

  const handleRenameFolder = useCallback((folderId: string, newName: string) => {
    setFolders((prev) =>
      prev.map((f) => (f.id === folderId ? { ...f, name: newName } : f))
    );
  }, []);

  const handleMoveDraftToFolder = useCallback(
    (draftId: string, folderId: string) => {
      const targetDraft = drafts.find((d) => d.id === draftId);
      const targetFolder = folders.find((f) => f.id === folderId);
      if (!targetDraft || !targetFolder || targetDraft.folderId === folderId) return;

      const updated: PoemDraft = {
        ...targetDraft,
        folderId,
        updatedAt: Date.now(),
      };
      setDrafts((prev) => prev.map((d) => (d.id === draftId ? updated : d)));
      recordActivity(
        targetDraft.id,
        targetDraft.title,
        'moved',
        `Stored in "${targetFolder.name}"`
      );
      showTemporaryToast(`Moved to ${targetFolder.name}`);

      if (connectedDir) {
        writePoemToDirectory(connectedDir, updated, targetFolder.name);
      }
    },
    [drafts, folders, connectedDir, recordActivity, showTemporaryToast]
  );

  const handleDeleteFolder = useCallback(
    (folderId: string) => {
      const fallbackId = folders.find((f) => f.id !== folderId)?.id ?? 'folder-notebooks';
      setDrafts((prev) =>
        prev.map((d) => (d.folderId === folderId ? { ...d, folderId: fallbackId } : d))
      );
      setFolders((prev) => prev.filter((f) => f.id !== folderId));
      if (activeFolderId === folderId) setActiveFolderId('all');
    },
    [folders, activeFolderId]
  );

  const handleConfirmImport = useCallback(
    (importedPoems: PoemDraft[], targetFolderId: string) => {
      if (importedPoems.length === 0) return;
      const folderName = folders.find((f) => f.id === targetFolderId)?.name ?? 'Notebooks';
      setDrafts((prev) => [...importedPoems, ...prev]);
      setActiveDraftId(importedPoems[0].id);
      setActiveWorkspace('editor');
      if (activeFolderId !== 'all' && activeFolderId !== targetFolderId) {
        setActiveFolderId(targetFolderId);
      }
      setMobileDrawer('none');

      for (const poem of importedPoems) {
        recordActivity(poem.id, poem.title, 'imported', `Imported into ${folderName}`);
        if (connectedDir) {
          writePoemToDirectory(connectedDir, poem, folderName);
        }
      }

      showTemporaryToast(
        `Imported ${importedPoems.length} ${importedPoems.length === 1 ? 'poem' : 'poems'}`
      );
    },
    [activeFolderId, connectedDir, folders, recordActivity, showTemporaryToast]
  );

  const handleImportFiles = useCallback(
    async (fileList: FileList) => {
      const targetFolder =
        activeFolderId !== 'all'
          ? activeFolderId
          : folders[0]?.id ?? 'folder-notebooks';
      const imported: PoemDraft[] = [];

      for (const file of Array.from(fileList)) {
        if (
          !file.name.match(/\.(txt|text|md|markdown)$/i) &&
          file.type &&
          !file.type.startsWith('text/')
        ) {
          continue;
        }
        const text = await file.text();
        imported.push(...parseTextToPoems(file.name, text, targetFolder, true));
      }

      if (imported.length > 0) {
        handleConfirmImport(imported, targetFolder);
      }
    },
    [activeFolderId, folders, handleConfirmImport]
  );

  const handleConnectLocalFolder = useCallback(async () => {
    const res = await connectLocalDirectory();
    if (res.error) {
      setDirNotice(res.error);
      return;
    }
    if (res.handle) {
      setConnectedDir(res.handle);
      setDirNotice(null);
      if (res.importedDrafts && res.importedDrafts.length > 0) {
        setDrafts((prev) => {
          const existingNames = new Set(prev.map((d) => d.fileName));
          const fresh = res.importedDrafts!.filter((d) => !existingNames.has(d.fileName));
          return [...fresh, ...prev];
        });
        setActiveDraftId(res.importedDrafts[0].id);
      }
      showTemporaryToast(`Linked "${res.handle.name}"`);
    }
  }, [showTemporaryToast]);

  const handleSaveToDisk = useCallback(async () => {
    if (!activeDraft) return;
    savePoemSnapshot(activeDraft, 'manual', 'Saved to .txt');
    const folderName = folders.find((f) => f.id === activeDraft.folderId)?.name;
    if (connectedDir) {
      const ok = await writePoemToDirectory(connectedDir, activeDraft, folderName);
      if (ok) {
        recordActivity(
          activeDraft.id,
          activeDraft.title,
          'exported',
          `Synced ${activeDraft.fileName} to ${connectedDir.name}`
        );
        showTemporaryToast(`Saved to ${connectedDir.name}/${activeDraft.fileName}`);
        return;
      }
    }
    const outcome = await savePoemToLocalFile(activeDraft);
    if (outcome === 'saved-picker') {
      recordActivity(
        activeDraft.id,
        activeDraft.title,
        'exported',
        `Saved ${activeDraft.fileName}`
      );
      showTemporaryToast(`Saved ${activeDraft.fileName}`);
    } else if (outcome === 'downloaded') {
      recordActivity(
        activeDraft.id,
        activeDraft.title,
        'exported',
        `Downloaded ${activeDraft.fileName}`
      );
      showTemporaryToast(`Downloaded ${activeDraft.fileName}`);
    }
  }, [activeDraft, connectedDir, folders, recordActivity, savePoemSnapshot, showTemporaryToast]);

  const handleSaveManualSnapshot = useCallback(
    (note?: string) => {
      if (!activeDraft) return;
      savePoemSnapshot(activeDraft, 'manual', note);
      recordActivity(
        activeDraft.id,
        activeDraft.title,
        'snapshot',
        note ? `Saved version: ${note}` : 'Saved version snapshot'
      );
      showTemporaryToast('Saved version');
    },
    [activeDraft, recordActivity, savePoemSnapshot, showTemporaryToast]
  );

  const handleRestoreRevision = useCallback(
    (revision: PoemRevision) => {
      if (!activeDraft) return;
      // Preserve current version before restoring
      savePoemSnapshot(activeDraft, 'restore', 'Before restore');
      handleUpdateDraft({
        title: revision.title,
        content: revision.content,
      });
      const timeLabel = new Date(revision.savedAt).toLocaleTimeString(undefined, {
        hour: 'numeric',
        minute: '2-digit',
      });
      recordActivity(
        activeDraft.id,
        revision.title,
        'restored',
        `Restored version from ${timeLabel}`
      );
      showTemporaryToast('Version restored');
    },
    [activeDraft, handleUpdateDraft, recordActivity, savePoemSnapshot, showTemporaryToast]
  );

  const handleExportRevision = useCallback(
    (revision: PoemRevision) => {
      const tempPoem: PoemDraft = {
        id: revision.id,
        title: revision.title,
        fileName: sanitizeFileName(`${revision.title || 'poem'}-version`),
        content: revision.content,
        folderId: activeDraft?.folderId ?? 'folder-notebooks',
        status: 'draft',
        pinned: false,
        createdAt: revision.savedAt,
        updatedAt: revision.savedAt,
      };
      downloadPoemAsTxt(tempPoem);
      showTemporaryToast(`Exported ${tempPoem.fileName}`);
    },
    [activeDraft, showTemporaryToast]
  );

  const handleUpdateCritique = useCallback(
    (next: PoemCritiqueData) => {
      if (!activeDraft) return;
      setCritiquesByPoem((prev) => ({
        ...prev,
        [activeDraft.id]: next,
      }));
    },
    [activeDraft]
  );

  const handleApplyUnpunctuatedText = useCallback(
    (nextContent: string) => {
      if (!activeDraft) return;
      savePoemSnapshot(activeDraft, 'manual', 'Before punctuation removal test');
      handleUpdateDraft({ content: nextContent });
      recordActivity(
        activeDraft.id,
        activeDraft.title,
        'snapshot',
        'Applied punctuation-free exercise'
      );
      showTemporaryToast('Applied punctuation-free draft (backup saved)');
    },
    [activeDraft, handleUpdateDraft, recordActivity, savePoemSnapshot, showTemporaryToast]
  );

  // Global keyboard shortcuts (Esc exits Focus Mode, Ctrl/Cmd+S saves .txt, Ctrl/Cmd+Shift+F toggles Focus)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (focusMode) setFocusMode(false);
        setMobileDrawer('none');
      } else if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setFocusMode((v) => !v);
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveToDisk();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode, handleSaveToDisk]);

  const handleHighlightLookupWord = useCallback(
    (word: string, range: { start: number; end: number }, forceOpenPanel?: boolean) => {
      setSelectionRange(range);
      if (autoLookupOnSelect || forceOpenPanel) {
        setLookupQuery(word.toLowerCase());
      }
      if (forceOpenPanel) {
        setToolsTab('word');
        setShowRightSidebar(true);
        if (window.innerWidth < 1024) {
          setMobileDrawer('right');
        }
      }
    },
    [autoLookupOnSelect]
  );

  const handleFindWordFromCursor = useCallback(() => {
    if (!activeDraft) return;
    const el = textareaRef.current;
    const pos = el?.selectionStart ?? selectionRange.start ?? 0;
    const left = activeDraft.content.slice(0, pos).match(/[A-Za-z'’-]+$/)?.[0] ?? '';
    const right = activeDraft.content.slice(pos).match(/^[A-Za-z'’-]+/)?.[0] ?? '';
    const word = (left + right).trim();
    if (word) {
      setSelectionRange({ start: pos - left.length, end: pos + right.length });
      setLookupQuery(word.toLowerCase());
      return;
    }
    // Fallback to last word in poem
    const allWords = activeDraft.content.match(/[A-Za-z'’-]+/g);
    if (allWords && allWords.length > 0) {
      setLookupQuery(allWords[allWords.length - 1].toLowerCase());
    }
  }, [activeDraft, selectionRange.start]);

  const handleApplyWordToEditor = useCallback(
    (word: string) => {
      if (!activeDraft) return;
      const el = textareaRef.current;
      const start = el ? el.selectionStart : selectionRange.start;
      const end = el ? el.selectionEnd : selectionRange.end;
      const content = activeDraft.content;

      let replacement = word;
      if (end > start) {
        const selected = content.slice(start, end);
        if (selected[0] && selected[0] === selected[0].toUpperCase()) {
          replacement = word.charAt(0).toUpperCase() + word.slice(1);
        }
        const nextContent = content.slice(0, start) + replacement + content.slice(end);
        handleUpdateDraft({ content: nextContent });
        const newPos = start + replacement.length;
        setSelectionRange({ start: newPos, end: newPos });
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(newPos, newPos);
          }
        }, 10);
      } else {
        const before = content.slice(0, start);
        const needsSpaceBefore = before.length > 0 && !/[\s\n]$/.test(before);
        const after = content.slice(end);
        const needsSpaceAfter = after.length > 0 && !/^[\s\n.,;:!?]/.test(after);
        const insertion =
          (needsSpaceBefore ? ' ' : '') + replacement + (needsSpaceAfter ? ' ' : '');
        const nextContent = before + insertion + after;
        handleUpdateDraft({ content: nextContent });
        const newPos = before.length + insertion.length;
        setTimeout(() => {
          if (textareaRef.current) {
            textareaRef.current.focus();
            textareaRef.current.setSelectionRange(newPos, newPos);
          }
        }, 10);
      }
    },
    [activeDraft, selectionRange, handleUpdateDraft]
  );

  const handleReplaceSpelling = useCallback(
    (issue: SpellIssue, replacement: string) => {
      if (!activeDraft) return;
      const before = activeDraft.content.slice(0, issue.startIndex);
      const after = activeDraft.content.slice(issue.endIndex);
      if (activeDraft.content.slice(issue.startIndex, issue.endIndex) !== issue.word) {
        return;
      }
      handleUpdateDraft({ content: before + replacement + after });
    },
    [activeDraft, handleUpdateDraft]
  );

  const handleReplaceAllSpelling = useCallback(
    (cleanWord: string, replacement: string) => {
      if (!activeDraft) return;
      const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
      const nextContent = activeDraft.content.replace(regex, (match) => {
        if (match[0] && match[0] === match[0].toUpperCase()) {
          return replacement.charAt(0).toUpperCase() + replacement.slice(1);
        }
        return replacement.toLowerCase();
      });
      handleUpdateDraft({ content: nextContent });
    },
    [activeDraft, handleUpdateDraft]
  );

  const handleIgnoreWord = useCallback((cleanWord: string) => {
    setIgnoredWords((prev) =>
      prev.includes(cleanWord) ? prev : [...prev, cleanWord]
    );
  }, []);

  const handleAddToPersonalDict = useCallback((word: string) => {
    const clean = word.toLowerCase();
    setPersonalDict((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
  }, []);

  const handleRemoveFromPersonalDict = useCallback((word: string) => {
    setPersonalDict((prev) => prev.filter((w) => w !== word));
  }, []);

  const hasHighlightedSelection = selectionRange.end > selectionRange.start;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#FCFCFA] text-zinc-900 dark:bg-[#09090B] dark:text-zinc-100">
      {/* 3-Zone Top Bar Contract (hidden in Distraction-Free Focus Mode) */}
      {!focusMode && (
        <header className="flex shrink-0 items-center justify-between gap-8 border-b border-zinc-200 bg-white px-4 py-3 dark:border-zinc-800 dark:bg-[#09090B] sm:px-6">
          {/* Zone 1: Single-element Brand Wordmark */}
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setFocusMode(false);
              setActiveWorkspace('editor');
            }}
            className="font-serif text-xl font-bold tracking-tight text-zinc-900 whitespace-nowrap shrink-0 dark:text-zinc-50"
          >
            Conza
          </a>

          {/* Zone 2: 5 single-line workspace navigation links */}
          <nav className="flex items-center gap-4 overflow-x-auto text-xs font-medium text-zinc-600 dark:text-zinc-400 sm:gap-6 sm:text-sm">
            <button
              type="button"
              onClick={() => {
                setActiveWorkspace('editor');
                if (window.innerWidth < 1024) {
                  setMobileDrawer((d) => (d === 'left' ? 'none' : 'left'));
                } else {
                  setShowLeftSidebar((v) => !v);
                }
              }}
              className={`transition-colors hover:text-zinc-900 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 ${
                activeWorkspace === 'editor' && showLeftSidebar
                  ? 'text-zinc-900 dark:text-zinc-100'
                  : ''
              }`}
            >
              Manuscripts
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveWorkspace('editor');
                setToolsTab('word');
                setShowRightSidebar(true);
                if (window.innerWidth < 1024) {
                  setMobileDrawer('right');
                }
              }}
              className={`transition-colors hover:text-zinc-900 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 ${
                activeWorkspace === 'editor' && showRightSidebar && toolsTab === 'word'
                  ? 'text-zinc-900 underline decoration-blue-600 decoration-2 underline-offset-8 dark:text-zinc-100 dark:decoration-blue-400'
                  : ''
              }`}
            >
              Rhymes &amp; Synonyms
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveWorkspace('editor');
                setToolsTab('spell');
                setShowRightSidebar(true);
                if (window.innerWidth < 1024) {
                  setMobileDrawer('right');
                }
              }}
              className={`transition-colors hover:text-zinc-900 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 ${
                activeWorkspace === 'editor' && showRightSidebar && toolsTab === 'spell'
                  ? 'text-zinc-900 underline decoration-blue-600 decoration-2 underline-offset-8 dark:text-zinc-100 dark:decoration-blue-400'
                  : ''
              }`}
            >
              Spell Check
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveWorkspace('editor');
                setFocusMode(true);
              }}
              className="hidden transition-colors hover:text-zinc-900 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 sm:inline-block"
            >
              Focus Mode
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveWorkspace((w) => (w === 'vault' ? 'editor' : 'vault'));
                setMobileDrawer('none');
              }}
              className={`transition-colors hover:text-zinc-900 whitespace-nowrap shrink-0 dark:hover:text-zinc-100 ${
                activeWorkspace === 'vault'
                  ? 'text-zinc-900 underline decoration-blue-600 decoration-2 underline-offset-8 dark:text-zinc-100 dark:decoration-blue-400'
                  : ''
              }`}
            >
              Passwords
            </button>
          </nav>

          {/* Zone 3: 1 Primary CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => handleCreateDraft()}
              className="rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 whitespace-nowrap shrink-0 dark:bg-blue-500 dark:hover:bg-blue-600"
            >
              New Poem
            </button>
          </div>
        </header>
      )}

      {/* Main Workspace */}
      {activeWorkspace === 'vault' && !focusMode ? (
        <PasswordVault onBackToEditor={() => setActiveWorkspace('editor')} />
      ) : (
      <div className="relative flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Left Sidebar */}
        {!focusMode && showLeftSidebar && activeDraft && (
          <div className="hidden w-72 shrink-0 lg:block">
            <DraftsSidebar
              drafts={drafts}
              folders={folders}
              activeDraftId={activeDraft.id}
              activeFolderId={activeFolderId}
              connectedDirName={connectedDir?.name ?? null}
              dirNotice={dirNotice}
              onSelectDraft={(id) => {
                if (activeDraft) savePoemSnapshot(activeDraft, 'auto');
                setActiveDraftId(id);
              }}
              onSelectFolder={setActiveFolderId}
              onCreateDraft={handleCreateDraft}
              onDeleteDraft={handleDeleteDraft}
              onDuplicateDraft={handleDuplicateDraft}
              onTogglePinDraft={handleTogglePinDraft}
              onMoveDraftToFolder={handleMoveDraftToFolder}
              onDownloadDraft={(d) => {
                downloadPoemAsTxt(d);
                recordActivity(d.id, d.title, 'exported', `Downloaded ${d.fileName}`);
              }}
              onDownloadFolderAnthology={downloadCollectionAsTxt}
              onCreateFolder={handleCreateFolder}
              onRenameFolder={handleRenameFolder}
              onDeleteFolder={handleDeleteFolder}
              onImportFiles={handleImportFiles}
              onOpenImportModal={() => setShowImportModal(true)}
              onConnectLocalFolder={handleConnectLocalFolder}
              onClearDirNotice={() => setDirNotice(null)}
              onOpenAbout={() => setShowAboutModal(true)}
            />
          </div>
        )}

        {/* Mobile Left Drawer Overlay */}
        {!focusMode && mobileDrawer === 'left' && activeDraft && (
          <div className="fixed inset-0 z-40 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileDrawer('none')}
            />
            <div className="relative z-10 h-full w-80 max-w-[85vw]">
              <DraftsSidebar
                drafts={drafts}
                folders={folders}
                activeDraftId={activeDraft.id}
                activeFolderId={activeFolderId}
                connectedDirName={connectedDir?.name ?? null}
                dirNotice={dirNotice}
                onSelectDraft={(id) => {
                  if (activeDraft) savePoemSnapshot(activeDraft, 'auto');
                  setActiveDraftId(id);
                }}
                onSelectFolder={setActiveFolderId}
                onCreateDraft={handleCreateDraft}
                onDeleteDraft={handleDeleteDraft}
                onDuplicateDraft={handleDuplicateDraft}
                onTogglePinDraft={handleTogglePinDraft}
                onMoveDraftToFolder={handleMoveDraftToFolder}
                onDownloadDraft={(d) => {
                  downloadPoemAsTxt(d);
                  recordActivity(d.id, d.title, 'exported', `Downloaded ${d.fileName}`);
                }}
                onDownloadFolderAnthology={downloadCollectionAsTxt}
                onCreateFolder={handleCreateFolder}
                onRenameFolder={handleRenameFolder}
                onDeleteFolder={handleDeleteFolder}
                onImportFiles={handleImportFiles}
                onOpenImportModal={() => setShowImportModal(true)}
                onConnectLocalFolder={handleConnectLocalFolder}
                onClearDirNotice={() => setDirNotice(null)}
                onOpenAbout={() => setShowAboutModal(true)}
                onCloseMobile={() => setMobileDrawer('none')}
              />
            </div>
          </div>
        )}

        {/* Center Poetry Editor */}
        {activeDraft && (
          <PoetryEditor
            draft={activeDraft}
            folders={folders}
            fontStyle={fontStyle}
            theme={theme}
            focusMode={focusMode}
            spellCheckEnabled={spellCheckEnabled}
            showScansion={showScansion}
            spellIssues={spellIssues}
            revisionCount={activePoemRevisions.length}
            textareaRef={textareaRef}
            saveToast={saveToast}
            onUpdateDraft={handleUpdateDraft}
            onMoveToFolder={(folderId) =>
              handleMoveDraftToFolder(activeDraft.id, folderId)
            }
            onOpenHistory={() => {
              setToolsTab('history');
              setShowRightSidebar(true);
              if (window.innerWidth < 1024) setMobileDrawer('right');
            }}
            onOpenCritique={() => {
              setToolsTab('critique');
              setShowRightSidebar(true);
              if (window.innerWidth < 1024) setMobileDrawer('right');
            }}
            onChangeFontStyle={setFontStyle}
            onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            onToggleFocusMode={() => setFocusMode((v) => !v)}
            onToggleSpellCheck={() => setSpellCheckEnabled((v) => !v)}
            onToggleScansion={() => setShowScansion((v) => !v)}
            onSaveToDisk={handleSaveToDisk}
            onOpenImportModal={() => setShowImportModal(true)}
            onOpenAbout={() => setShowAboutModal(true)}
            onDownloadTxt={() => {
              downloadPoemAsTxt(activeDraft);
              recordActivity(
                activeDraft.id,
                activeDraft.title,
                'exported',
                `Downloaded ${activeDraft.fileName}`
              );
              showTemporaryToast(`Downloaded ${activeDraft.fileName}`);
            }}
            onCursorOrSelectionChange={(start, end) =>
              setSelectionRange({ start, end })
            }
            onHighlightLookupWord={handleHighlightLookupWord}
            onReplaceSpelling={handleReplaceSpelling}
            onIgnoreWord={handleIgnoreWord}
            onAddToPersonalDict={handleAddToPersonalDict}
          />
        )}

        {/* Desktop Right Utility Sidebar (Rhymes & Synonyms + Spell Check + Critique + History) */}
        {!focusMode && showRightSidebar && (
          <div className="hidden w-88 shrink-0 lg:block xl:w-96">
            <ToolsPanel
              activeTab={toolsTab}
              onTabChange={setToolsTab}
              lexiconReady={lexiconReady}
              lookupQuery={lookupQuery}
              onLookupQueryChange={setLookupQuery}
              rhymeResult={rhymeResult}
              synonymResult={synonymResult}
              isLoadingSynonyms={isLoadingSynonyms}
              hasHighlightedSelection={hasHighlightedSelection}
              autoLookupOnSelect={autoLookupOnSelect}
              onToggleAutoLookup={() => setAutoLookupOnSelect((v) => !v)}
              onApplyWordToEditor={handleApplyWordToEditor}
              onFindWordFromCursor={handleFindWordFromCursor}
              spellIssues={spellIssues}
              personalDict={personalDict}
              onReplaceSpelling={handleReplaceSpelling}
              onReplaceAllSpelling={handleReplaceAllSpelling}
              onIgnoreWord={handleIgnoreWord}
              onAddToPersonalDict={handleAddToPersonalDict}
              onRemoveFromPersonalDict={handleRemoveFromPersonalDict}
              activePoemTitle={activeDraft?.title ?? ''}
              poemRevisions={activePoemRevisions}
              activityHistory={activityHistory}
              onSaveSnapshot={handleSaveManualSnapshot}
              onRestoreRevision={handleRestoreRevision}
              onExportRevision={handleExportRevision}
              onSelectPoemFromHistory={(poemId) => {
                if (drafts.some((d) => d.id === poemId)) {
                  setActiveDraftId(poemId);
                }
              }}
              onClearActivityHistory={() => setActivityHistory([])}
              activePoem={activeDraft}
              critiqueData={activeCritiqueData}
              onUpdateCritique={handleUpdateCritique}
              onApplyUnpunctuatedText={handleApplyUnpunctuatedText}
            />
          </div>
        )}

        {/* Mobile Right Drawer Overlay */}
        {!focusMode && mobileDrawer === 'right' && (
          <div className="fixed inset-0 z-40 flex justify-end lg:hidden">
            <div
              className="fixed inset-0 bg-black/40"
              onClick={() => setMobileDrawer('none')}
            />
            <div className="relative z-10 h-full w-88 max-w-[90vw]">
              <ToolsPanel
                activeTab={toolsTab}
                onTabChange={setToolsTab}
                lexiconReady={lexiconReady}
                lookupQuery={lookupQuery}
                onLookupQueryChange={setLookupQuery}
                rhymeResult={rhymeResult}
                synonymResult={synonymResult}
                isLoadingSynonyms={isLoadingSynonyms}
                hasHighlightedSelection={hasHighlightedSelection}
                autoLookupOnSelect={autoLookupOnSelect}
                onToggleAutoLookup={() => setAutoLookupOnSelect((v) => !v)}
                onApplyWordToEditor={handleApplyWordToEditor}
                onFindWordFromCursor={handleFindWordFromCursor}
                spellIssues={spellIssues}
                personalDict={personalDict}
                onReplaceSpelling={handleReplaceSpelling}
                onReplaceAllSpelling={handleReplaceAllSpelling}
                onIgnoreWord={handleIgnoreWord}
                onAddToPersonalDict={handleAddToPersonalDict}
                onRemoveFromPersonalDict={handleRemoveFromPersonalDict}
                activePoemTitle={activeDraft?.title ?? ''}
                poemRevisions={activePoemRevisions}
                activityHistory={activityHistory}
                onSaveSnapshot={handleSaveManualSnapshot}
                onRestoreRevision={handleRestoreRevision}
                onExportRevision={handleExportRevision}
                onSelectPoemFromHistory={(poemId) => {
                  if (drafts.some((d) => d.id === poemId)) {
                    setActiveDraftId(poemId);
                    setMobileDrawer('none');
                  }
                }}
                onClearActivityHistory={() => setActivityHistory([])}
                activePoem={activeDraft}
                critiqueData={activeCritiqueData}
                onUpdateCritique={handleUpdateCritique}
                onApplyUnpunctuatedText={handleApplyUnpunctuatedText}
                onCloseMobile={() => setMobileDrawer('none')}
              />
            </div>
          </div>
        )}
      </div>
      )}

      <ImportModal
        isOpen={showImportModal}
        folders={folders}
        defaultFolderId={activeFolderId}
        onClose={() => setShowImportModal(false)}
        onConfirmImport={handleConfirmImport}
      />

      <AboutModal
        isOpen={showAboutModal}
        onClose={() => setShowAboutModal(false)}
      />
    </div>
  );
}
