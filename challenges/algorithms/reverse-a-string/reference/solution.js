/**
 * @param {string} text
 * @returns {string}
 */
export function reverseText(text) {
  let reversed = ''
  for (let i = text.length - 1; i >= 0; i--) reversed += text[i]
  return reversed
}
