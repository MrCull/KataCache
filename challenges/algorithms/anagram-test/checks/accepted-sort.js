// Another correct approach: sort both strings and compare.
export function isAnagram(first, second) {
  return [...first].sort().join('') === [...second].sort().join('')
}
