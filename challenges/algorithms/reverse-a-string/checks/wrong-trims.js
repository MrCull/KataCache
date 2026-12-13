// Plausible mistake: tidies the text first, which drops leading and trailing spaces.
export function reverseText(text) {
  return [...text.trim()].reverse().join('')
}
