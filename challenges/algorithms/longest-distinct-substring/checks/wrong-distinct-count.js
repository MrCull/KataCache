// Plausible mistake: counts the distinct characters in the whole text.
export function longestDistinctRun(text) {
  return new Set(text).size
}
