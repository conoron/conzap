import { DEFAULT_FOLDERS, STARTER_DRAFTS } from '../data/starterDrafts';
import type {
  ActivityHistoryEntry,
  EditorFontStyle,
  PoemCritiqueData,
  PoemDraft,
  PoemFolder,
  PoemRevision,
} from '../types/poetry';

const STORAGE_KEYS = {
  DRAFTS: 'stanza_poems_v1',
  FOLDERS: 'stanza_folders_v1',
  PERSONAL_DICT: 'stanza_personal_dict_v1',
  THEME: 'stanza_theme_v1',
  FONT: 'stanza_font_v1',
  INITIALIZED: 'stanza_initialized_v1',
  REVISIONS: 'stanza_revisions_v1',
  ACTIVITY: 'stanza_activity_v1',
  CRITIQUES: 'conza_critiques_v1',
};

export function sanitizeFileName(raw: string): string {
  const base = raw
    .trim()
    .replace(/\.txt$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return `${base || 'untitled-poem'}.txt`;
}

export function titleFromFileName(fileName: string): string {
  const stripped = fileName.replace(/\.(txt|text|md|markdown)$/i, '');
  const spaced = stripped.replace(/[-_]+/g, ' ').trim();
  if (!spaced) return 'Untitled Poem';
  return spaced.replace(/\b\w/g, (c) => c.toUpperCase());
}

export function serializePoemToText(poem: Pick<PoemDraft, 'title' | 'content'>): string {
  const cleanTitle = poem.title.trim();
  const body = poem.content.replace(/\r\n/g, '\n');
  if (!cleanTitle) return body;
  return `${cleanTitle}\n\n${body}`;
}

export function parseTextFileToPoem(
  fileName: string,
  rawText: string,
  folderId: string,
  explicitTitle?: string
): PoemDraft {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  const lines = normalized.split('\n');
  let title = explicitTitle?.trim() || titleFromFileName(fileName);
  let content = normalized;

  // Support Markdown H1 heading as title when explicitTitle is omitted
  if (!explicitTitle?.trim() && /^#\s+(.+)$/.test(lines[0]?.trim() ?? '')) {
    title = lines[0].trim().replace(/^#\s+/, '').trim() || title;
    const restStart = lines[1]?.trim() === '' ? 2 : 1;
    content = lines.slice(restStart).join('\n');
  } else if (
    !explicitTitle?.trim() &&
    lines.length >= 3 &&
    lines[0].trim().length > 0 &&
    lines[0].trim().length <= 80 &&
    lines[1].trim() === ''
  ) {
    // If line 1 is short, non-empty, and line 2 is blank, treat line 1 as poem title
    title = lines[0].trim();
    content = lines.slice(2).join('\n');
  }

  const now = Date.now();
  return {
    id: `poem-${now}-${Math.random().toString(36).slice(2, 7)}`,
    title,
    fileName: sanitizeFileName(explicitTitle?.trim() || fileName.replace(/\.(md|markdown)$/i, '')),
    content,
    folderId,
    status: 'draft',
    pinned: false,
    createdAt: now,
    updatedAt: now,
  };
}

export function parseTextToPoems(
  fileName: string,
  rawText: string,
  folderId: string,
  splitAnthology = false
): PoemDraft[] {
  const normalized = rawText.replace(/\r\n/g, '\n').replace(/^\uFEFF/, '');
  if (splitAnthology) {
    const sections = normalized
      .split(/\n{2,}(?:—{10,}|-{10,})\n{2,}/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    if (sections.length > 1) {
      return sections.map((section, idx) => {
        const draft = parseTextFileToPoem(`${fileName}-${idx + 1}`, section, folderId);
        draft.fileName = sanitizeFileName(draft.title || `${fileName}-${idx + 1}`);
        return draft;
      });
    }
  }
  return [parseTextFileToPoem(fileName, normalized, folderId)];
}

export function loadWorkspaceFromStorage(): {
  drafts: PoemDraft[];
  folders: PoemFolder[];
  personalDict: string[];
  theme: 'light' | 'dark';
  fontStyle: EditorFontStyle;
} {
  try {
    const initialized = localStorage.getItem(STORAGE_KEYS.INITIALIZED);
    const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
    const savedFont = localStorage.getItem(STORAGE_KEYS.FONT);
    const savedPersonal = localStorage.getItem(STORAGE_KEYS.PERSONAL_DICT);

    let drafts: PoemDraft[] = STARTER_DRAFTS;
    let folders: PoemFolder[] = DEFAULT_FOLDERS;

    if (initialized) {
      const rawDrafts = localStorage.getItem(STORAGE_KEYS.DRAFTS);
      const rawFolders = localStorage.getItem(STORAGE_KEYS.FOLDERS);
      if (rawDrafts) drafts = JSON.parse(rawDrafts);
      if (rawFolders) folders = JSON.parse(rawFolders);
    } else {
      localStorage.setItem(STORAGE_KEYS.INITIALIZED, '1');
      localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(STARTER_DRAFTS));
      localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(DEFAULT_FOLDERS));
    }

    const theme: 'light' | 'dark' =
      savedTheme === 'dark' || savedTheme === 'light'
        ? savedTheme
        : window.matchMedia?.('(prefers-color-scheme: dark)').matches
          ? 'dark'
          : 'light';

    const fontStyle: EditorFontStyle =
      savedFont === 'serif' || savedFont === 'sans' || savedFont === 'mono'
        ? savedFont
        : 'serif';

    const personalDict: string[] = savedPersonal ? JSON.parse(savedPersonal) : [];

    return { drafts, folders, personalDict, theme, fontStyle };
  } catch {
    return {
      drafts: STARTER_DRAFTS,
      folders: DEFAULT_FOLDERS,
      personalDict: [],
      theme: 'light',
      fontStyle: 'serif',
    };
  }
}

export function saveDraftsToStorage(drafts: PoemDraft[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.DRAFTS, JSON.stringify(drafts));
  } catch {
    // Ignore quota issues silently
  }
}

export function saveFoldersToStorage(folders: PoemFolder[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.FOLDERS, JSON.stringify(folders));
  } catch {
    // Ignore
  }
}

export function savePersonalDictToStorage(words: string[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.PERSONAL_DICT, JSON.stringify(words));
  } catch {
    // Ignore
  }
}

export function savePreferencesToStorage(theme: 'light' | 'dark', fontStyle: EditorFontStyle): void {
  try {
    localStorage.setItem(STORAGE_KEYS.THEME, theme);
    localStorage.setItem(STORAGE_KEYS.FONT, fontStyle);
  } catch {
    // Ignore
  }
}

export function loadHistoryFromStorage(): {
  revisions: PoemRevision[];
  activity: ActivityHistoryEntry[];
} {
  try {
    const rawRev = localStorage.getItem(STORAGE_KEYS.REVISIONS);
    const rawAct = localStorage.getItem(STORAGE_KEYS.ACTIVITY);
    return {
      revisions: rawRev ? (JSON.parse(rawRev) as PoemRevision[]) : [],
      activity: rawAct ? (JSON.parse(rawAct) as ActivityHistoryEntry[]) : [],
    };
  } catch {
    return { revisions: [], activity: [] };
  }
}

export function saveRevisionsToStorage(revisions: PoemRevision[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.REVISIONS, JSON.stringify(revisions));
  } catch {
    // Ignore
  }
}

export function saveActivityToStorage(activity: ActivityHistoryEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACTIVITY, JSON.stringify(activity));
  } catch {
    // Ignore
  }
}

export function loadCritiquesFromStorage(): Record<string, PoemCritiqueData> {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CRITIQUES);
    return raw ? (JSON.parse(raw) as Record<string, PoemCritiqueData>) : {};
  } catch {
    return {};
  }
}

export function saveCritiquesToStorage(critiques: Record<string, PoemCritiqueData>): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CRITIQUES, JSON.stringify(critiques));
  } catch {
    // Ignore
  }
}

export function downloadCritiqueReportAsTxt(
  poem: PoemDraft,
  reportBody: string
): void {
  const fileName = sanitizeFileName(`${poem.title || 'poem'}-critique`);
  const blob = new Blob([reportBody], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Downloads a single poem as a clean UTF-8 .txt file */
export function downloadPoemAsTxt(poem: PoemDraft): void {
  const fileName = sanitizeFileName(poem.fileName || poem.title);
  const text = serializePoemToText(poem);
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Downloads a collection of poems into one structured plain-text manuscript */
export function downloadCollectionAsTxt(poems: PoemDraft[], collectionName: string): void {
  const divider = '\n\n' + '—'.repeat(40) + '\n\n';
  const combined = poems
    .map((p) => serializePoemToText(p))
    .join(divider);
  const blob = new Blob([combined], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = sanitizeFileName(`${collectionName}-anthology`);
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Attempts native File System Access save dialog, falling back to browser download */
export async function savePoemToLocalFile(poem: PoemDraft): Promise<'saved-picker' | 'downloaded' | 'cancelled'> {
  const fileName = sanitizeFileName(poem.fileName || poem.title);
  const text = serializePoemToText(poem);

  const w = window as unknown as {
    showSaveFilePicker?: (opts: {
      suggestedName: string;
      types: Array<{ description: string; accept: Record<string, string[]> }>;
    }) => Promise<{
      createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
    }>;
  };

  if (typeof w.showSaveFilePicker === 'function') {
    try {
      const handle = await w.showSaveFilePicker({
        suggestedName: fileName,
        types: [
          {
            description: 'Plain Text Poem',
            accept: { 'text/plain': ['.txt'] },
          },
        ],
      });
      const writable = await handle.createWritable();
      await writable.write(text);
      await writable.close();
      return 'saved-picker';
    } catch (err) {
      const name = err instanceof Error ? err.name : '';
      if (name === 'AbortError') return 'cancelled';
      // Fall through to standard .txt download if blocked by iframe SecurityError
    }
  }

  downloadPoemAsTxt(poem);
  return 'downloaded';
}

export interface DirectoryHandleLike {
  name: string;
  entries: () => AsyncIterable<[string, FileSystemHandleLike]>;
  getFileHandle: (name: string, options?: { create?: boolean }) => Promise<FileSystemFileHandleLike>;
  getDirectoryHandle?: (
    name: string,
    options?: { create?: boolean }
  ) => Promise<DirectoryHandleLike>;
}

interface FileSystemHandleLike {
  kind: 'file' | 'directory';
  name: string;
  getFile?: () => Promise<File>;
}

interface FileSystemFileHandleLike {
  createWritable: () => Promise<{ write: (data: string) => Promise<void>; close: () => Promise<void> }>;
}

export async function connectLocalDirectory(): Promise<{
  handle?: DirectoryHandleLike;
  importedDrafts?: PoemDraft[];
  error?: string;
}> {
  const w = window as unknown as {
    showDirectoryPicker?: (opts?: { mode?: 'read' | 'readwrite' }) => Promise<DirectoryHandleLike>;
  };

  if (typeof w.showDirectoryPicker !== 'function') {
    return {
      error: 'Direct folder linking requires a Chromium desktop browser. Use Open .txt or Download .txt anytime.',
    };
  }

  try {
    const handle = await w.showDirectoryPicker({ mode: 'readwrite' });
    const importedDrafts: PoemDraft[] = [];

    for await (const [entryName, entryHandle] of handle.entries()) {
      if (entryHandle.kind === 'file' && /\.txt$/i.test(entryName) && entryHandle.getFile) {
        const file = await entryHandle.getFile();
        const text = await file.text();
        const draft = parseTextFileToPoem(entryName, text, 'folder-notebooks');
        draft.diskSynced = true;
        importedDrafts.push(draft);
      }
    }

    return { handle, importedDrafts };
  } catch (err) {
    const name = err instanceof Error ? err.name : '';
    if (name === 'AbortError') {
      return {};
    }
    return {
      error:
        'Direct folder access is restricted in embedded preview windows. You can still import and download .txt files directly.',
    };
  }
}

export async function writePoemToDirectory(
  dirHandle: DirectoryHandleLike,
  poem: PoemDraft,
  folderName?: string
): Promise<boolean> {
  try {
    let targetDir = dirHandle;
    if (folderName && dirHandle.getDirectoryHandle) {
      const safeFolder = folderName
        .trim()
        .replace(/[\\/:*?"<>|]/g, '-')
        .replace(/\s+/g, ' ');
      if (safeFolder) {
        targetDir = await dirHandle.getDirectoryHandle(safeFolder, { create: true });
      }
    }
    const fileName = sanitizeFileName(poem.fileName || poem.title);
    const fileHandle = await targetDir.getFileHandle(fileName, { create: true });
    const writable = await fileHandle.createWritable();
    await writable.write(serializePoemToText(poem));
    await writable.close();
    return true;
  } catch {
    return false;
  }
}
