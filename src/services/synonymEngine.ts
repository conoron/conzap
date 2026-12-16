import { POETIC_THESAURUS_CLUSTERS } from '../data/poeticThesaurus';

export interface SynonymLookupResult {
  query: string;
  synonyms: string[];
  evocative: string[];
  source: 'local' | 'datamuse+local';
}

interface LocalEntry {
  synonyms: Set<string>;
  evocative: Set<string>;
}

let localIndex: Map<string, LocalEntry> | null = null;
const remoteCache = new Map<string, { synonyms: string[]; evocative: string[] }>();

function getLocalIndex(): Map<string, LocalEntry> {
  if (localIndex) return localIndex;
  const map = new Map<string, LocalEntry>();

  const ensure = (word: string): LocalEntry => {
    let entry = map.get(word);
    if (!entry) {
      entry = { synonyms: new Set<string>(), evocative: new Set<string>() };
      map.set(word, entry);
    }
    return entry;
  };

  for (const cluster of POETIC_THESAURUS_CLUSTERS) {
    for (const w of cluster.synonyms) {
      const entry = ensure(w.toLowerCase());
      for (const peer of cluster.synonyms) {
        const p = peer.toLowerCase();
        if (p !== w.toLowerCase()) entry.synonyms.add(p);
      }
      for (const ev of cluster.evocative) {
        const e = ev.toLowerCase();
        if (e !== w.toLowerCase()) entry.evocative.add(e);
      }
    }
    // Also index evocative words back to the cluster
    for (const w of cluster.evocative) {
      const entry = ensure(w.toLowerCase());
      for (const syn of cluster.synonyms) {
        const s = syn.toLowerCase();
        if (s !== w.toLowerCase()) entry.evocative.add(s);
      }
      for (const ev of cluster.evocative) {
        const e = ev.toLowerCase();
        if (e !== w.toLowerCase()) entry.evocative.add(e);
      }
    }
  }

  localIndex = map;
  return map;
}

/** Simple morphological normalization for common inflections */
function getCandidateStems(word: string): string[] {
  const stems = [word];
  if (word.endsWith('ies') && word.length > 4) stems.push(word.slice(0, -3) + 'y');
  if (word.endsWith('es') && word.length > 3) stems.push(word.slice(0, -2));
  if (word.endsWith('s') && word.length > 3) stems.push(word.slice(0, -1));
  if (word.endsWith('ing') && word.length > 5) {
    stems.push(word.slice(0, -3));
    stems.push(word.slice(0, -3) + 'e');
  }
  if (word.endsWith('ed') && word.length > 4) {
    stems.push(word.slice(0, -2));
    stems.push(word.slice(0, -1));
  }
  return stems;
}

export function lookupLocalSynonyms(rawQuery: string): SynonymLookupResult {
  const query = rawQuery.trim().toLowerCase().replace(/[^a-z'-]/g, '');
  if (!query) {
    return { query: '', synonyms: [], evocative: [], source: 'local' };
  }

  const idx = getLocalIndex();
  const synSet = new Set<string>();
  const evSet = new Set<string>();

  for (const stem of getCandidateStems(query)) {
    const entry = idx.get(stem);
    if (entry) {
      entry.synonyms.forEach((w) => {
        if (w !== query) synSet.add(w);
      });
      entry.evocative.forEach((w) => {
        if (w !== query && !synSet.has(w)) evSet.add(w);
      });
    }
  }

  return {
    query,
    synonyms: Array.from(synSet).slice(0, 24),
    evocative: Array.from(evSet).slice(0, 24),
    source: 'local',
  };
}

/**
 * Queries local poetic thesaurus instantaneously, then enriches with Datamuse API
 * (direct synonyms + related poetic vocabulary) if network access is available.
 */
export async function lookupSynonymsEnhanced(
  rawQuery: string,
  signal?: AbortSignal
): Promise<SynonymLookupResult> {
  const query = rawQuery.trim().toLowerCase().replace(/[^a-z'-]/g, '');
  const local = lookupLocalSynonyms(query);
  if (!query) return local;

  const cached = remoteCache.get(query);
  if (cached) {
    return {
      query,
      synonyms: mergeUnique(local.synonyms, cached.synonyms, query, 24),
      evocative: mergeUnique(local.evocative, cached.evocative, query, 24),
      source: 'datamuse+local',
    };
  }

  try {
    const [synRes, mlRes] = await Promise.all([
      fetch(`https://api.datamuse.com/words?rel_syn=${encodeURIComponent(query)}&max=20`, { signal }),
      fetch(`https://api.datamuse.com/words?ml=${encodeURIComponent(query)}&max=22`, { signal }),
    ]);

    if (!synRes.ok && !mlRes.ok) return local;

    const synData: Array<{ word: string }> = synRes.ok ? await synRes.json() : [];
    const mlData: Array<{ word: string }> = mlRes.ok ? await mlRes.json() : [];

    const remoteSyns = synData
      .map((d) => d.word.toLowerCase())
      .filter((w) => /^[a-z-]+$/.test(w) && w !== query);

    const synSet = new Set([...local.synonyms, ...remoteSyns]);
    const remoteEv = mlData
      .map((d) => d.word.toLowerCase())
      .filter((w) => /^[a-z-]+$/.test(w) && w !== query && !synSet.has(w));

    remoteCache.set(query, { synonyms: remoteSyns, evocative: remoteEv });

    return {
      query,
      synonyms: mergeUnique(local.synonyms, remoteSyns, query, 24),
      evocative: mergeUnique(local.evocative, remoteEv, query, 24),
      source: 'datamuse+local',
    };
  } catch {
    // Offline or aborted: return local poetic thesaurus cleanly
    return local;
  }
}

function mergeUnique(primary: string[], secondary: string[], exclude: string, limit: number): string[] {
  const seen = new Set<string>([exclude]);
  const out: string[] = [];
  for (const w of [...primary, ...secondary]) {
    if (!seen.has(w)) {
      seen.add(w);
      out.push(w);
      if (out.length >= limit) break;
    }
  }
  return out;
}
