// Plausible mistake: removes spaces but keeps punctuation.
export function isNormalisedPalindrome(text) {
  const cleaned = text.replace(/ /g, '').toLowerCase()
  return cleaned === [...cleaned].reverse().join('')
}
