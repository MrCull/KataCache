// Plausible mistake: the loop stops at index 1, so the first character is lost.
export function reverseText(text) {
  let reversed = ''
  for (let i = text.length - 1; i > 0; i--) reversed += text[i]
  return reversed
}
