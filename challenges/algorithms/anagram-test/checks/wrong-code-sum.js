// Plausible mistake: compares lengths and the sums of character codes.
export function isAnagram(first, second) {
  const sum = (s) => [...s].reduce((t, ch) => t + ch.charCodeAt(0), 0)
  return first.length === second.length && sum(first) === sum(second)
}
