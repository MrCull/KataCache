// Plausible mistake: takes each character of first at its next position in second,
// which can use up second too early.
export function longestCommonSubsequence(first, second) {
  let count = 0
  let from = 0
  for (const ch of first) {
    const at = second.indexOf(ch, from)
    if (at !== -1) {
      count++
      from = at + 1
    }
  }
  return count
}
