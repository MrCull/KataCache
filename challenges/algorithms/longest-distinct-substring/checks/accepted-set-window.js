// Another correct approach: a set of the window's characters, shrinking from the left on a repeat.
export function longestDistinctRun(text) {
  const inWindow = new Set()
  let left = 0
  let best = 0
  for (let right = 0; right < text.length; right++) {
    while (inWindow.has(text[right])) inWindow.delete(text[left++])
    inWindow.add(text[right])
    best = Math.max(best, right - left + 1)
  }
  return best
}
