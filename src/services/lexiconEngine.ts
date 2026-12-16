import type { LineAnalysis, RhymeMatch, RhymeQueryResult, SpellIssue } from '../types/poetry';

interface LexiconIndex {
  allWords: Set<string>;
  cmuWords: Set<string>;
  cmuMap: Map<string, string[]>; // word -> phoneme array
  rhymeBuckets: Map<string, string[]>; // perfect rhyme key -> words
  tailRhymeBuckets: Map<string, string[]>; // final stressed/secondary tail -> words
  vowelBuckets: Map<string, string[]>; // stressed vowel -> words
  codaBuckets: Map<string, string[]>; // final consonant cluster -> words
  soundexBuckets: Map<string, string[]>; // phonetic code -> words
}

let indexPromise: Promise<LexiconIndex> | null = null;
let cachedIndex: LexiconIndex | null = null;

const POETIC_WHITELIST = new Set([
  'o', 'i', 'a', "o'er", "e'er", "ne'er", "'tis", "'twas", "'twere", "'gainst",
  "'midst", "'neath", 'petrichor', 'starlit', 'moonlit', 'sunlit', 'twilit',
  'halcyon', 'susurrus', 'lullaby', 'ethereal', 'gossamer', 'vesper', 'nocturne',
  'sonnet', 'haiku', 'villanelle', 'sestina', 'stanza', 'caesura', 'enjambment',
  'evensong', 'candlelight', 'lamplight', 'rainwashed', 'misty', 'unspoken',
  'half-light', 'evermore', 'hereabouts', 'thereabouts', 'whilst', 'amongst',
  'amidst', 'betwixt', 'hither', 'thither', 'whither', 'whence', 'thence',
  'ere', 'oft', 'thy', 'thee', 'thou', 'thine', 'ye', 'art', 'dost', 'doth',
  'hath', 'shalt', 'wilt', 'hast', 'methinks', 'forsooth', 'perchance',
]);

const CONTRACTIONS_SUFFIXES = ["'s", "'t", "'ve", "'ll", "'re", "'d", "'m", "’s", "’t", "’ve", "’ll", "’re", "’d", "’m"];

function stripVariantSuffix(key: string): string {
  return key.replace(/\(\d+\)$/, '');
}

function isVowelPhoneme(p: string): boolean {
  return /^[AEIOU]/.test(p);
}

function stripStress(p: string): string {
  return p.replace(/[012]$/, '');
}

function getStressLevel(p: string): string {
  const m = p.match(/[012]$/);
  return m ? m[0] : '';
}

function getPerfectRhymeKey(phonemes: string[]): string {
  let idx = -1;
  for (let i = phonemes.length - 1; i >= 0; i--) {
    if (isVowelPhoneme(phonemes[i]) && getStressLevel(phonemes[i]) === '1') {
      idx = i;
      break;
    }
  }
  if (idx === -1) {
    for (let i = phonemes.length - 1; i >= 0; i--) {
      if (isVowelPhoneme(phonemes[i])) {
        idx = i;
        break;
      }
    }
  }
  if (idx === -1) return '';
  return phonemes.slice(idx).map(stripStress).join(' ');
}

function getTailRhymeKey(phonemes: string[]): string {
  let idx = -1;
  for (let i = phonemes.length - 1; i >= 0; i--) {
    if (isVowelPhoneme(phonemes[i])) {
      const stress = getStressLevel(phonemes[i]);
      if (stress === '1' || stress === '2') {
        idx = i;
        break;
      }
      if (idx === -1) idx = i;
    }
  }
  if (idx === -1) return '';
  return phonemes.slice(idx).map(stripStress).join(' ');
}

function getLastStressedVowel(phonemes: string[]): string {
  for (let i = phonemes.length - 1; i >= 0; i--) {
    if (isVowelPhoneme(phonemes[i]) && (getStressLevel(phonemes[i]) === '1' || getStressLevel(phonemes[i]) === '2')) {
      return stripStress(phonemes[i]);
    }
  }
  for (let i = phonemes.length - 1; i >= 0; i--) {
    if (isVowelPhoneme(phonemes[i])) {
      return stripStress(phonemes[i]);
    }
  }
  return '';
}

function getFinalCoda(phonemes: string[]): string {
  let lastVowel = -1;
  for (let i = phonemes.length - 1; i >= 0; i--) {
    if (isVowelPhoneme(phonemes[i])) {
      lastVowel = i;
      break;
    }
  }
  if (lastVowel === -1 || lastVowel === phonemes.length - 1) return '';
  return phonemes.slice(lastVowel + 1).join(' ');
}

function countPhonemeSyllables(phonemes: string[]): number {
  let count = 0;
  for (const p of phonemes) {
    if (isVowelPhoneme(p)) count++;
  }
  return Math.max(1, count);
}

function buildMeterString(phonemes: string[]): string {
  const parts: string[] = [];
  for (const p of phonemes) {
    if (isVowelPhoneme(p)) {
      const s = getStressLevel(p);
      parts.push(s === '1' ? 'DUM' : s === '2' ? 'Dum' : 'da');
    }
  }
  return parts.join('-') || 'da';
}

function soundex(word: string): string {
  const s = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!s) return '';
  const map: Record<string, string> = {
    b: '1', f: '1', p: '1', v: '1',
    c: '2', g: '2', j: '2', k: '2', q: '2', s: '2', x: '2', z: '2',
    d: '3', t: '3',
    l: '4',
    m: '5', n: '5',
    r: '6',
  };
  let code = s[0];
  let prev = map[s[0]] || '';
  for (let i = 1; i < s.length; i++) {
    const c = map[s[i]] || '';
    if (c && c !== prev) {
      code += c;
      if (code.length === 4) break;
    }
    prev = c || prev;
    if (!c && 'hw'.indexOf(s[i]) === -1) prev = '';
  }
  return code.padEnd(4, '0');
}

export async function initLexicon(): Promise<LexiconIndex> {
  if (cachedIndex) return cachedIndex;
  if (indexPromise) return indexPromise;

  indexPromise = (async () => {
    const [cmuMod, wordsMod] = await Promise.all([
      import('cmu-pronouncing-dictionary'),
      import('an-array-of-english-words'),
    ]);

    const cmuAny = cmuMod as unknown as {
      dictionary?: Record<string, string>;
      default?: Record<string, string> | { dictionary?: Record<string, string> };
    };
    const rawCmu: Record<string, string> =
      cmuAny.dictionary ??
      (cmuAny.default && 'dictionary' in cmuAny.default
        ? (cmuAny.default.dictionary as Record<string, string>)
        : (cmuAny.default as Record<string, string>)) ??
      {};

    const wordList: string[] = Array.isArray((wordsMod as { default?: string[] }).default)
      ? (wordsMod as { default: string[] }).default
      : (wordsMod as unknown as string[]);

    const allWords = new Set<string>(POETIC_WHITELIST);
    for (let i = 0; i < wordList.length; i++) {
      allWords.add(wordList[i].toLowerCase());
    }

    const cmuWords = new Set<string>();
    const cmuMap = new Map<string, string[]>();
    const rhymeBuckets = new Map<string, string[]>();
    const tailRhymeBuckets = new Map<string, string[]>();
    const vowelBuckets = new Map<string, string[]>();
    const codaBuckets = new Map<string, string[]>();
    const soundexBuckets = new Map<string, string[]>();

    for (const rawKey of Object.keys(rawCmu)) {
      const cleanKey = stripVariantSuffix(rawKey).toLowerCase();
      if (!/^[a-z']+$/.test(cleanKey)) continue;

      allWords.add(cleanKey);
      cmuWords.add(cleanKey);

      if (cmuMap.has(cleanKey)) continue; // keep primary pronunciation
      const phonemes = rawCmu[rawKey].trim().split(/\s+/);
      cmuMap.set(cleanKey, phonemes);

      // Only index clean alphabetic standard words for rhyme results
      if (/^[a-z]{2,}$/.test(cleanKey)) {
        const perfectKey = getPerfectRhymeKey(phonemes);
        if (perfectKey) {
          let bucket = rhymeBuckets.get(perfectKey);
          if (!bucket) {
            bucket = [];
            rhymeBuckets.set(perfectKey, bucket);
          }
          bucket.push(cleanKey);
        }

        const tailKey = getTailRhymeKey(phonemes);
        if (tailKey && tailKey !== perfectKey) {
          let bucket = tailRhymeBuckets.get(tailKey);
          if (!bucket) {
            bucket = [];
            tailRhymeBuckets.set(tailKey, bucket);
          }
          bucket.push(cleanKey);
        }

        const vowel = getLastStressedVowel(phonemes);
        if (vowel) {
          let bucket = vowelBuckets.get(vowel);
          if (!bucket) {
            bucket = [];
            vowelBuckets.set(vowel, bucket);
          }
          bucket.push(cleanKey);
        }

        const coda = getFinalCoda(phonemes);
        if (coda) {
          let bucket = codaBuckets.get(coda);
          if (!bucket) {
            bucket = [];
            codaBuckets.set(coda, bucket);
          }
          bucket.push(cleanKey);
        }

        const sx = soundex(cleanKey);
        if (sx) {
          let bucket = soundexBuckets.get(sx);
          if (!bucket) {
            bucket = [];
            soundexBuckets.set(sx, bucket);
          }
          bucket.push(cleanKey);
        }
      }
    }

    cachedIndex = {
      allWords,
      cmuWords,
      cmuMap,
      rhymeBuckets,
      tailRhymeBuckets,
      vowelBuckets,
      codaBuckets,
      soundexBuckets,
    };
    return cachedIndex;
  })();

  return indexPromise;
}

export function isLexiconReady(): boolean {
  return cachedIndex !== null;
}

/** Fallback heuristic syllable counter for unknown or coined poetic words */
export function estimateSyllablesHeuristic(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z]/g, '');
  if (!clean) return 0;
  if (clean.length <= 3) return 1;
  let w = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  w = w.replace(/^y/, '');
  const matches = w.match(/[aeiouy]{1,2}/g);
  return matches ? Math.max(1, matches.length) : 1;
}

export function countWordSyllables(word: string): number {
  const clean = word.toLowerCase().replace(/[^a-z']/g, '');
  if (!clean) return 0;
  if (cachedIndex) {
    const p = cachedIndex.cmuMap.get(clean);
    if (p) return countPhonemeSyllables(p);
  }
  return estimateSyllablesHeuristic(clean);
}

export function countLineSyllables(line: string): number {
  const tokens = line.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*/g);
  if (!tokens) return 0;
  let total = 0;
  for (const token of tokens) {
    if (token.includes('-')) {
      const parts = token.split('-');
      for (const part of parts) {
        total += countWordSyllables(part);
      }
    } else {
      total += countWordSyllables(token);
    }
  }
  return total;
}

function checkWordKnown(
  rawWord: string,
  index: LexiconIndex,
  personalDict: Set<string>,
  ignoredWords: Set<string>
): boolean {
  const normalized = rawWord.replace(/’/g, "'").toLowerCase();
  if (!normalized || normalized.length <= 1) return true;
  if (/^\d+$/.test(normalized)) return true;
  if (personalDict.has(normalized) || ignoredWords.has(normalized)) return true;
  if (index.allWords.has(normalized)) return true;

  // Possessives & common contractions
  for (const suffix of CONTRACTIONS_SUFFIXES) {
    if (normalized.endsWith(suffix)) {
      const stem = normalized.slice(0, -suffix.length);
      if (stem && (index.allWords.has(stem) || personalDict.has(stem))) return true;
    }
  }
  if (normalized.endsWith("s'") && index.allWords.has(normalized.slice(0, -1))) {
    return true;
  }

  // Hyphenated compounds
  if (normalized.includes('-')) {
    const parts = normalized.split('-').filter(Boolean);
    if (parts.length > 1 && parts.every((part) => checkWordKnown(part, index, personalDict, ignoredWords))) {
      return true;
    }
  }

  // Regular plural/tense fallback if dictionary omits an inflected poetic form
  if (normalized.endsWith('s') && normalized.length > 3 && index.allWords.has(normalized.slice(0, -1))) {
    return true;
  }

  return false;
}

function damerauLevenshtein(a: string, b: string): number {
  const al = a.length;
  const bl = b.length;
  if (Math.abs(al - bl) > 3) return 99;
  const dp: number[][] = Array.from({ length: al + 1 }, () => new Array(bl + 1).fill(0));
  for (let i = 0; i <= al; i++) dp[i][0] = i;
  for (let j = 0; j <= bl; j++) dp[0][j] = j;

  for (let i = 1; i <= al; i++) {
    for (let j = 1; j <= bl; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        dp[i][j] = Math.min(dp[i][j], dp[i - 2][j - 2] + 1);
      }
    }
  }
  return dp[al][bl];
}

function matchCasing(original: string, suggestion: string): string {
  if (original.length > 1 && original === original.toUpperCase()) {
    return suggestion.toUpperCase();
  }
  if (original[0] && original[0] === original[0].toUpperCase()) {
    return suggestion.charAt(0).toUpperCase() + suggestion.slice(1);
  }
  return suggestion;
}

export function getSpellingSuggestions(originalWord: string, limit = 5): string[] {
  if (!cachedIndex) return [];
  const lower = originalWord.replace(/’/g, "'").toLowerCase();
  if (!lower) return [];

  const candidates = new Map<string, number>(); // word -> score (lower is better)
  const alphabet = 'abcdefghijklmnopqrstuvwxyz';

  const register = (cand: string, baseCost: number) => {
    if (!cachedIndex) return;
    if (cand === lower) return;
    if (!cachedIndex.allWords.has(cand)) return;
    const isCmu = cachedIndex.cmuWords.has(cand);
    const score = baseCost + (isCmu ? 0 : 0.65);
    const existing = candidates.get(cand);
    if (existing === undefined || score < existing) {
      candidates.set(cand, score);
    }
  };

  // 1. Fast 1-edit neighborhood
  for (let i = 0; i < lower.length; i++) {
    // deletion
    register(lower.slice(0, i) + lower.slice(i + 1), 1);
    // transposition
    if (i < lower.length - 1) {
      register(lower.slice(0, i) + lower[i + 1] + lower[i] + lower.slice(i + 2), 0.9);
    }
    // replacement
    for (let c = 0; c < alphabet.length; c++) {
      register(lower.slice(0, i) + alphabet[c] + lower.slice(i + 1), 1.05);
    }
  }
  // insertion
  for (let i = 0; i <= lower.length; i++) {
    for (let c = 0; c < alphabet.length; c++) {
      register(lower.slice(0, i) + alphabet[c] + lower.slice(i), 1.05);
    }
  }

  // 2. Phonetic Soundex bucket lookup (catches 2-edit & phonetic misspellings cleanly)
  const sx = soundex(lower);
  if (sx) {
    const bucket = cachedIndex.soundexBuckets.get(sx) ?? [];
    for (let i = 0; i < bucket.length; i++) {
      const w = bucket[i];
      if (Math.abs(w.length - lower.length) <= 3) {
        const dist = damerauLevenshtein(lower, w);
        if (dist <= 3) {
          register(w, dist + 0.15);
        }
      }
    }
  }

  // 3. Space split check (e.g. "ofthe" -> "of the")
  if (lower.length >= 4 && candidates.size < 2) {
    for (let i = 2; i <= lower.length - 2; i++) {
      const left = lower.slice(0, i);
      const right = lower.slice(i);
      if (cachedIndex.cmuWords.has(left) && cachedIndex.cmuWords.has(right)) {
        candidates.set(`${left} ${right}`, 1.8);
      }
    }
  }

  return Array.from(candidates.entries())
    .sort((a, b) => a[1] - b[1] || a[0].length - b[0].length)
    .slice(0, limit)
    .map(([word]) => matchCasing(originalWord, word));
}

export function checkSpelling(
  text: string,
  personalWords: string[] = [],
  ignoredWords: string[] = []
): SpellIssue[] {
  if (!cachedIndex || !text) return [];
  const personalSet = new Set(personalWords.map((w) => w.toLowerCase()));
  const ignoredSet = new Set(ignoredWords.map((w) => w.toLowerCase()));

  const issues: SpellIssue[] = [];
  const lines = text.split('\n');
  let offset = 0;

  const wordRegex = /\b[A-Za-z][A-Za-z'’-]*[A-Za-z]\b|\b[A-Za-z]\b/g;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const lineText = lines[lineIdx];
    wordRegex.lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = wordRegex.exec(lineText)) !== null) {
      const word = match[0];
      const cleanWord = word.replace(/’/g, "'").toLowerCase();

      // Skip intentional ALL CAPS Roman numerals or single letters
      if (word.length <= 1) continue;
      if (/^[IVXLCDM]+$/.test(word) && word.length <= 4) continue;

      if (!checkWordKnown(word, cachedIndex, personalSet, ignoredSet)) {
        issues.push({
          id: `${lineIdx}-${match.index}-${cleanWord}`,
          word,
          cleanWord,
          startIndex: offset + match.index,
          endIndex: offset + match.index + word.length,
          line: lineIdx + 1,
          lineText: lineText.trim(),
          suggestions: getSpellingSuggestions(word, 4),
        });
      }
    }
    offset += lineText.length + 1; // +1 for '\n'
  }

  return issues;
}

export function findRhymes(rawQuery: string): RhymeQueryResult {
  const query = rawQuery.trim().toLowerCase().replace(/[^a-z']/g, '');
  if (!query || !cachedIndex) {
    return {
      query,
      foundInLexicon: false,
      syllables: query ? estimateSyllablesHeuristic(query) : 0,
      pronunciation: '',
      meter: '',
      perfect: [],
      slant: [],
    };
  }

  const phonemes = cachedIndex.cmuMap.get(query);
  if (!phonemes) {
    return {
      query,
      foundInLexicon: false,
      syllables: estimateSyllablesHeuristic(query),
      pronunciation: '',
      meter: '',
      perfect: [],
      slant: [],
    };
  }

  const syllables = countPhonemeSyllables(phonemes);
  const meter = buildMeterString(phonemes);
  const pronunciation = phonemes.join(' · ');

  const perfectKey = getPerfectRhymeKey(phonemes);
  const tailKey = getTailRhymeKey(phonemes);
  const vowel = getLastStressedVowel(phonemes);
  const coda = getFinalCoda(phonemes);

  const seen = new Set<string>([query]);
  const perfect: RhymeMatch[] = [];
  const slant: RhymeMatch[] = [];

  const isCleanWord = (w: string) =>
    /^[a-z]{2,18}$/.test(w) && cachedIndex!.allWords.has(w);

  const addPerfect = (w: string, subkind: 'masculine' | 'feminine') => {
    if (seen.has(w) || !isCleanWord(w)) return;
    seen.add(w);
    const p = cachedIndex!.cmuMap.get(w);
    if (!p) return;
    perfect.push({
      word: w,
      syllables: countPhonemeSyllables(p),
      meter: buildMeterString(p),
      kind: 'perfect',
      subkind,
    });
  };

  if (perfectKey) {
    const exactList = cachedIndex.rhymeBuckets.get(perfectKey) ?? [];
    for (const w of exactList) {
      addPerfect(w, syllables > 1 ? 'feminine' : 'masculine');
    }
    const tailList = cachedIndex.tailRhymeBuckets.get(perfectKey) ?? [];
    for (const w of tailList) {
      addPerfect(w, 'masculine');
    }
  }

  if (tailKey && tailKey !== perfectKey) {
    const tailList = cachedIndex.rhymeBuckets.get(tailKey) ?? [];
    for (const w of tailList) {
      addPerfect(w, 'masculine');
    }
  }

  // Sort perfect rhymes cleanly: shorter/common syllable counts first, then alphabetical
  perfect.sort((a, b) => a.syllables - b.syllables || a.word.localeCompare(b.word));

  // Build slant rhymes (assonance + consonance)
  if (vowel && coda) {
    const vowelPeers = cachedIndex.vowelBuckets.get(vowel) ?? [];
    const codaPeers = cachedIndex.codaBuckets.get(coda) ?? [];
    const codaSet = new Set(codaPeers);

    // Priority 1: Shares vowel AND shares part of final coda (very close near-rhyme)
    const lastCodaChar = coda.split(' ').pop() ?? '';
    for (const w of vowelPeers) {
      if (slant.length >= 60) break;
      if (seen.has(w) || !isCleanWord(w)) continue;
      const p = cachedIndex.cmuMap.get(w);
      if (!p) continue;
      const wCoda = getFinalCoda(p);
      if (wCoda && lastCodaChar && wCoda.includes(lastCodaChar)) {
        seen.add(w);
        slant.push({
          word: w,
          syllables: countPhonemeSyllables(p),
          meter: buildMeterString(p),
          kind: 'slant',
          subkind: 'assonance',
        });
      }
    }

    // Priority 2: Pure assonance (same stressed vowel)
    for (const w of vowelPeers) {
      if (slant.length >= 85) break;
      if (seen.has(w) || !isCleanWord(w)) continue;
      const p = cachedIndex.cmuMap.get(w);
      if (!p) continue;
      const wSyl = countPhonemeSyllables(p);
      if (Math.abs(wSyl - syllables) <= 1) {
        seen.add(w);
        slant.push({
          word: w,
          syllables: wSyl,
          meter: buildMeterString(p),
          kind: 'slant',
          subkind: 'assonance',
        });
      }
    }

    // Priority 3: Consonance (same final consonant cluster)
    for (const w of codaSet) {
      if (slant.length >= 120) break;
      if (seen.has(w) || !isCleanWord(w)) continue;
      const p = cachedIndex.cmuMap.get(w);
      if (!p) continue;
      const wSyl = countPhonemeSyllables(p);
      if (wSyl <= 2) {
        seen.add(w);
        slant.push({
          word: w,
          syllables: wSyl,
          meter: buildMeterString(p),
          kind: 'slant',
          subkind: 'consonance',
        });
      }
    }
  } else if (vowel) {
    // Open vowel ending (e.g., "sky", "blue", "tree")
    const vowelPeers = cachedIndex.vowelBuckets.get(vowel) ?? [];
    for (const w of vowelPeers) {
      if (slant.length >= 90) break;
      if (seen.has(w) || !isCleanWord(w)) continue;
      const p = cachedIndex.cmuMap.get(w);
      if (!p) continue;
      seen.add(w);
      slant.push({
        word: w,
        syllables: countPhonemeSyllables(p),
        meter: buildMeterString(p),
        kind: 'slant',
        subkind: 'assonance',
      });
    }
  }

  return {
    query,
    foundInLexicon: true,
    syllables,
    pronunciation,
    meter,
    perfect: perfect.slice(0, 140),
    slant: slant.slice(0, 100),
  };
}

/** Analyzes each line of a poem for syllable counts and stanza end-rhyme scheme labels (A, B, C...) */
export function analyzePoemLines(text: string): LineAnalysis[] {
  const lines = text.split('\n');
  const results: LineAnalysis[] = [];
  let stanzaRhymeMap = new Map<string, string>();
  let nextCharCode = 65; // 'A'

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const trimmed = raw.trim();

    if (!trimmed) {
      // Blank line resets stanza rhyme scheme mapping for readability
      stanzaRhymeMap = new Map<string, string>();
      nextCharCode = 65;
      results.push({
        lineNumber: i + 1,
        text: raw,
        syllables: 0,
        endWord: '',
        rhymeLabel: '',
      });
      continue;
    }

    const syllables = countLineSyllables(trimmed);
    const wordMatches = trimmed.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g);
    const endWord = wordMatches ? wordMatches[wordMatches.length - 1].toLowerCase().replace(/’/g, "'") : '';

    let rhymeLabel = '';
    if (endWord && cachedIndex) {
      const phonemes = cachedIndex.cmuMap.get(endWord);
      const key = phonemes ? getTailRhymeKey(phonemes) || getPerfectRhymeKey(phonemes) : `~${endWord.slice(-2)}`;
      if (key) {
        const existing = stanzaRhymeMap.get(key);
        if (existing) {
          rhymeLabel = existing;
        } else if (nextCharCode <= 90) {
          const letter = String.fromCharCode(nextCharCode++);
          stanzaRhymeMap.set(key, letter);
          rhymeLabel = letter;
        }
      }
    }

    results.push({
      lineNumber: i + 1,
      text: raw,
      syllables,
      endWord,
      rhymeLabel,
    });
  }

  return results;
}
