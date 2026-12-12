// Plausible mistake: drops digits as well as punctuation.
export function isNormalisedPalindrome(text) {
  const cleaned = text.replace(/[^a-z]/gi, '').toLowerCase()
  return cleaned === [...cleaned].reverse().join('')
}
