/**
 * @param {string} text
 * @returns {string}
 */
export function reverseText(text) {
  const characters = []
  for (let i = text.length - 1; i >= 0; i--) characters.push(text[i])
  return characters.join('')
}
