export type DraftStatus = 'draft' | 'revising' | 'final';

export type EditorFontStyle = 'serif' | 'sans' | 'mono';

export interface PoemFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface PoemDraft {
  id: string;
  title: string;
  fileName: string; // e.g., "autumn-rain.txt"
  content: string;
  folderId: string;
  status: DraftStatus;
  pinned: boolean;
  createdAt: number;
  updatedAt: number;
  /** Optional handle name if synced from local disk via File System Access API */
  diskSynced?: boolean;
}

export interface SpellIssue {
  id: string;
  word: string;
  cleanWord: string;
  startIndex: number;
  endIndex: number;
  line: number;
  lineText: string;
  suggestions: string[];
}

export interface RhymeMatch {
  word: string;
  syllables: number;
  meter: string; // e.g., "da-DUM"
  kind: 'perfect' | 'slant';
  subkind?: 'assonance' | 'consonance' | 'feminine' | 'masculine';
}

export interface RhymeQueryResult {
  query: string;
  foundInLexicon: boolean;
  syllables: number;
  pronunciation: string;
  meter: string;
  perfect: RhymeMatch[];
  slant: RhymeMatch[];
}

export interface LineAnalysis {
  lineNumber: number;
  text: string;
  syllables: number;
  endWord: string;
  rhymeLabel: string; // 'A', 'B', etc., or ''
}

export interface PoemRevision {
  id: string;
  poemId: string;
  title: string;
  content: string;
  savedAt: number;
  kind: 'auto' | 'manual' | 'restore';
  note?: string;
}

export interface ActivityHistoryEntry {
  id: string;
  poemId: string;
  poemTitle: string;
  action: 'created' | 'edited' | 'snapshot' | 'restored' | 'moved' | 'exported' | 'imported';
  detail: string;
  timestamp: number;
}

export interface PoemCritiqueData {
  checkedIds: string[];
  notes: Record<string, string>;
  updatedAt: number;
}

