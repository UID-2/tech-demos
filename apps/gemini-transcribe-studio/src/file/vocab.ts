export const VOCAB_LIMIT = 1000;

const EDGE_PUNCTUATION = /^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu;

export function parseVocabList(raw: string): string[] {
  const terms: string[] = [];
  for (const part of raw.split(/[,\n]/)) {
    const term = part.trim();
    if (!term) continue;
    terms.push(term);
    if (terms.length >= VOCAB_LIMIT) break;
  }
  return terms;
}

export function normalizeToken(value: string): string {
  return value.replace(EDGE_PUNCTUATION, "").toLowerCase();
}

export function wordMatchesVocab(word: string, terms: readonly string[]): boolean {
  const normalized = normalizeToken(word);
  if (!normalized) return false;
  return terms.some((term) => normalizeToken(term) === normalized);
}
