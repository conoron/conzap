import { analyzePoemLines, countLineSyllables } from './lexiconEngine';

export interface ChecklistItemDef {
  id: string;
  section: 'core' | 'technical' | 'arc';
  title: string;
  prompt: string;
  diagnosticKey?:
    | 'density'
    | 'toBe'
    | 'diction'
    | 'abstractions'
    | 'lineBreaks'
    | 'rhythm'
    | 'sound'
    | 'rhyme'
    | 'voice'
    | 'punctuation';
}

export const JUNE_JORDAN_CHECKLIST: ChecklistItemDef[] = [
  // Core Questions
  {
    id: 'core-read-aloud-1',
    section: 'core',
    title: 'Read it aloud',
    prompt: 'Hear the breath, cadence, and natural pauses of the poem from start to finish.',
  },
  {
    id: 'core-is-poem',
    section: 'core',
    title: 'Is it a poem?',
    prompt:
      'Does it tell the truth with maximum impact in minimal words, using precision, density, and intensity of expression?',
    diagnosticKey: 'density',
  },
  {
    id: 'core-purpose',
    section: 'core',
    title: 'What is its purpose?',
    prompt: 'Identify the central urgency, insight, or transformation driving the poem.',
  },
  {
    id: 'core-coherent',
    section: 'core',
    title: 'Is it coherent?',
    prompt: 'Do the images, logic, and emotional turns hold together without confusion?',
  },
  {
    id: 'core-strengths',
    section: 'core',
    title: 'What are the strengths of the poem?',
    prompt: 'Note the strongest lines, images, or sonic moments worth protecting and amplifying.',
  },
  {
    id: 'core-weaknesses',
    section: 'core',
    title: 'What are the weaknesses of the poem?',
    prompt: 'Pinpoint slack phrasing, filler lines, or unearned leaps that need revision.',
  },
  {
    id: 'core-good-poem',
    section: 'core',
    title: 'Is it a good poem?',
    prompt: 'Assess whether the poem succeeds on its own terms as an essential piece of writing.',
  },

  // Technical Checklist
  {
    id: 'tech-verbs',
    section: 'technical',
    title: 'Strong, descriptive verbs',
    prompt: 'Replace passive or generic verbs with active, muscular verbs that carry image and motion.',
  },
  {
    id: 'tech-to-be',
    section: 'technical',
    title: 'Eliminate all forms of the verb “to be”',
    prompt:
      'Hunt down am, is, are, was, were, be, been, and being—recast those lines with vivid action.',
    diagnosticKey: 'toBe',
  },
  {
    id: 'tech-diction',
    section: 'technical',
    title: 'Singularity and vividness of diction',
    prompt: 'Favor exact, surprising, unforgettable words over worn phrases or clichés.',
    diagnosticKey: 'diction',
  },
  {
    id: 'tech-specificity',
    section: 'technical',
    title: 'Specificity / resonant and representative details',
    prompt: 'Anchor moments in named objects, textures, places, and sensory facts.',
  },
  {
    id: 'tech-abstractions',
    section: 'technical',
    title: 'Avoidance of abstractions and generalities',
    prompt: 'Show rather than summarize—translate abstract nouns into concrete scenes.',
    diagnosticKey: 'abstractions',
  },
  {
    id: 'tech-line-breaks',
    section: 'technical',
    title: 'Defensible line breaks',
    prompt: 'Every line ending should earn its pause, tension, or double-meaning.',
    diagnosticKey: 'lineBreaks',
  },
  {
    id: 'tech-rhythm',
    section: 'technical',
    title: 'Compelling horizontal & vertical rhythm',
    prompt: 'Check the musical pulse across each line and the visual/rhythmic drop down the stanza.',
    diagnosticKey: 'rhythm',
  },
  {
    id: 'tech-sound',
    section: 'technical',
    title: 'Alliteration / Assonance / Dissonance',
    prompt: 'Use echoing consonants and vowels deliberately to bind or contrast phrases.',
    diagnosticKey: 'sound',
  },
  {
    id: 'tech-rhyme',
    section: 'technical',
    title: 'Rhyme',
    prompt: 'Confirm whether end or internal rhymes feel organic rather than forced.',
    diagnosticKey: 'rhyme',
  },
  {
    id: 'tech-voice',
    section: 'technical',
    title: 'Consistency of voice, distance & diction',
    prompt: 'Ensure speaker perspective and register remain deliberate throughout.',
    diagnosticKey: 'voice',
  },
  {
    id: 'tech-dramatic-inconsistencies',
    section: 'technical',
    title: 'Dramatic inconsistencies',
    prompt: 'Check for unintentional shifts in tense, tone, or speaker believability.',
  },
  {
    id: 'tech-punctuation',
    section: 'technical',
    title: 'Omit unnecessary punctuation',
    prompt:
      'Test removing commas, dashes, and dots—let word choice and syntax carry questions and pauses on their own.',
    diagnosticKey: 'punctuation',
  },

  // Arc & Closing
  {
    id: 'arc-complete',
    section: 'arc',
    title: 'Is it complete?',
    prompt: 'Does the poem feel finished, or is it stopping early or running past its true ending?',
  },
  {
    id: 'arc-dramatic-event',
    section: 'arc',
    title: 'Is it a dramatic event?',
    prompt: 'Does something shift, collide, or transform during the time of the poem?',
  },
  {
    id: 'arc-structure',
    section: 'arc',
    title: 'Beginning, middle development & satisfying landing',
    prompt: 'Verify a strong opening hook, escalating middle movement, and an ending that lands.',
  },
  {
    id: 'arc-tradition',
    section: 'arc',
    title: 'Fit within or change a tradition of poems',
    prompt: 'Consider what lineage or form the poem speaks to—and how it bends or renews it.',
  },
  {
    id: 'arc-read-aloud-2',
    section: 'arc',
    title: 'Read the poem aloud again & repeat passage',
    prompt: 'After revising, read aloud once more and run a second pass through the guidelines.',
  },
];

export interface ToBeMatch {
  line: number;
  word: string;
}

export interface AbstractMatch {
  line: number;
  word: string;
}

export interface WeakBreakMatch {
  line: number;
  endWord: string;
}

export interface SoundCluster {
  line: number;
  words: string[];
}

export interface PoemCritiqueAnalysis {
  wordCount: number;
  lineCount: number;
  stanzaCount: number;
  uniqueWordRatio: number;
  toBeMatches: ToBeMatch[];
  abstractMatches: AbstractMatch[];
  clicheMatches: Array<{ line: number; phrase: string }>;
  weakLineBreaks: WeakBreakMatch[];
  syllableMin: number;
  syllableMax: number;
  syllableAvg: number;
  soundClusters: SoundCluster[];
  rhymeSchemeSummary: string;
  voiceSummary: string;
  punctuation: {
    total: number;
    commas: number;
    periods: number;
    dashes: number;
    questions: number;
    exclamations: number;
    semicolons: number;
  };
  strippedPunctuationText: string;
}

const TO_BE_REGEX = /\b(am|is|are|was|were|be|been|being|isn't|aren't|wasn't|weren't|i'm|you're|we're|they're|he's|she's|it's|that's|there's)\b/gi;

const ABSTRACT_WORDS = new Set([
  'love', 'hate', 'truth', 'beauty', 'freedom', 'justice', 'pain', 'sorrow',
  'joy', 'happiness', 'sadness', 'anger', 'fear', 'hope', 'faith', 'destiny',
  'eternity', 'infinity', 'nothing', 'everything', 'always', 'never', 'forever',
  'reality', 'existence', 'soul', 'spirit', 'passion', 'desire', 'memory',
  'time', 'life', 'death', 'peace', 'chaos', 'loneliness', 'emptiness',
]);

const WEAK_END_WORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'on', 'at', 'to', 'for', 'with', 'by', 'from',
  'and', 'or', 'but', 'as', 'if', 'that', 'this', 'which', 'who', 'its', 'my',
  'your', 'his', 'her', 'their', 'our',
]);

const COMMON_CLICHES = [
  'broken heart',
  'dead of night',
  'darkness falls',
  'tears fell',
  'quiet as a',
  'cold as ice',
  'lost in thought',
  'deep inside',
  'end of time',
  'shining bright',
  'crystal clear',
  'at the end of the day',
  'heavy heart',
  'fades away',
];

export function analyzePoemForCritique(content: string): PoemCritiqueAnalysis {
  const normalized = content.replace(/\r\n/g, '\n');
  const rawLines = normalized.split('\n');
  const nonEmptyLines = rawLines.filter((l) => l.trim().length > 0);
  const stanzas = normalized
    .trim()
    .split(/\n\s*\n+/)
    .filter((s) => s.trim().length > 0);

  const allWords = (normalized.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g) ?? []).map((w) =>
    w.toLowerCase().replace(/’/g, "'")
  );
  const uniqueWords = new Set(allWords);
  const uniqueWordRatio =
    allWords.length > 0 ? Math.round((uniqueWords.size / allWords.length) * 100) : 0;

  const toBeMatches: ToBeMatch[] = [];
  const abstractMatches: AbstractMatch[] = [];
  const clicheMatches: Array<{ line: number; phrase: string }> = [];
  const weakLineBreaks: WeakBreakMatch[] = [];
  const soundClusters: SoundCluster[] = [];

  let firstPerson = 0;
  let secondPerson = 0;
  let thirdPerson = 0;

  const syllableCounts: number[] = [];

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    const trimmed = line.trim();
    if (!trimmed) continue;
    const lineNum = i + 1;

    // 1. "to be" verbs
    TO_BE_REGEX.lastIndex = 0;
    let m: RegExpExecArray | null;
    while ((m = TO_BE_REGEX.exec(line)) !== null) {
      toBeMatches.push({ line: lineNum, word: m[0] });
    }

    // 2. Words in line
    const lineWords = (trimmed.match(/[A-Za-z]+(?:['’][A-Za-z]+)?/g) ?? []).map((w) =>
      w.toLowerCase().replace(/’/g, "'")
    );

    // Abstract nouns/generalities
    for (const w of lineWords) {
      if (ABSTRACT_WORDS.has(w)) {
        abstractMatches.push({ line: lineNum, word: w });
      }
      if (/^(i|me|my|mine|myself|we|us|our|ours)$/.test(w)) firstPerson++;
      else if (/^(you|your|yours|yourself|thy|thee|thou)$/.test(w)) secondPerson++;
      else if (/^(he|him|his|she|her|hers|they|them|their|theirs)$/.test(w)) thirdPerson++;
    }

    // 3. Cliches
    const lowerLine = trimmed.toLowerCase();
    for (const phrase of COMMON_CLICHES) {
      if (lowerLine.includes(phrase)) {
        clicheMatches.push({ line: lineNum, phrase });
      }
    }

    // 4. Line breaks ending on weak structural words
    if (lineWords.length > 1) {
      const endWord = lineWords[lineWords.length - 1];
      if (WEAK_END_WORDS.has(endWord)) {
        weakLineBreaks.push({ line: lineNum, endWord });
      }
    }

    // 5. Syllables
    syllableCounts.push(countLineSyllables(trimmed));

    // 6. Alliteration (3+ words or adjacent words sharing initial consonant sound)
    const consonantWords = lineWords.filter((w) => w.length >= 3 && /^[bcdfghjklmnpqrstvwxyz]/.test(w));
    const initialMap = new Map<string, string[]>();
    for (const w of consonantWords) {
      const ch = w[0];
      const arr = initialMap.get(ch) ?? [];
      if (!arr.includes(w)) arr.push(w);
      initialMap.set(ch, arr);
    }
    for (const words of initialMap.values()) {
      if (words.length >= 2) {
        soundClusters.push({ line: lineNum, words: words.slice(0, 4) });
        break;
      }
    }
  }

  // Rhyme scheme summary
  const lineAnalyses = analyzePoemLines(content);
  const stanzaSchemes: string[] = [];
  let currentScheme = '';
  for (const la of lineAnalyses) {
    if (!la.text.trim()) {
      if (currentScheme) {
        stanzaSchemes.push(currentScheme);
        currentScheme = '';
      }
    } else if (la.rhymeLabel) {
      currentScheme += la.rhymeLabel;
    }
  }
  if (currentScheme) stanzaSchemes.push(currentScheme);

  const hasRepeatedRhyme = stanzaSchemes.some((scheme) => {
    const seen = new Set<string>();
    for (const ch of scheme) {
      if (seen.has(ch)) return true;
      seen.add(ch);
    }
    return false;
  });

  const rhymeSchemeSummary =
    stanzaSchemes.length === 0
      ? 'No lines yet'
      : hasRepeatedRhyme
        ? stanzaSchemes.join(' · ')
        : 'Unrhymed / Free verse';

  const voiceParts: string[] = [];
  if (firstPerson > 0) voiceParts.push(`1st person (${firstPerson})`);
  if (secondPerson > 0) voiceParts.push(`2nd person (${secondPerson})`);
  if (thirdPerson > 0) voiceParts.push(`3rd person (${thirdPerson})`);
  const voiceSummary =
    voiceParts.length > 0 ? voiceParts.join(' · ') : 'Observational / no personal pronouns';

  // Punctuation counts + June Jordan stripped-punctuation test
  const commas = (normalized.match(/,/g) ?? []).length;
  const periods = (normalized.match(/\./g) ?? []).length;
  const dashes = (normalized.match(/[-—–]/g) ?? []).length;
  const questions = (normalized.match(/\?/g) ?? []).length;
  const exclamations = (normalized.match(/!/g) ?? []).length;
  const semicolons = (normalized.match(/[;:]/g) ?? []).length;
  const totalPunct = commas + periods + dashes + questions + exclamations + semicolons;

  const strippedPunctuationText = normalized
    .replace(/[.,;!?—–]+/g, '')
    .replace(/\s+-\s+/g, ' ')
    .replace(/[ \t]+$/gm, '');

  const syllableMin = syllableCounts.length ? Math.min(...syllableCounts) : 0;
  const syllableMax = syllableCounts.length ? Math.max(...syllableCounts) : 0;
  const syllableAvg = syllableCounts.length
    ? Math.round((syllableCounts.reduce((a, b) => a + b, 0) / syllableCounts.length) * 10) / 10
    : 0;

  return {
    wordCount: allWords.length,
    lineCount: nonEmptyLines.length,
    stanzaCount: stanzas.length,
    uniqueWordRatio,
    toBeMatches,
    abstractMatches,
    clicheMatches,
    weakLineBreaks,
    syllableMin,
    syllableMax,
    syllableAvg,
    soundClusters,
    rhymeSchemeSummary,
    voiceSummary,
    punctuation: {
      total: totalPunct,
      commas,
      periods,
      dashes,
      questions,
      exclamations,
      semicolons,
    },
    strippedPunctuationText,
  };
}
