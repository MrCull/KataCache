// Another correct approach: split into characters, reverse, join.
export function reverseText(text) {
  return text.split('').reverse().join('')
}
