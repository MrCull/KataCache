// Plausible mistake: compares letters without ignoring case.
export function isNormalisedPalindrome(text) {
  const cleaned = text.replace(/[^A-Za-z0-9]/g, '')
  return cleaned === [...cleaned].reverse().join('')
}
