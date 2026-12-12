// A slower but correct approach: repeatedly delete adjacent matching pairs.
export function isBalanced(text) {
  let previous
  do {
    previous = text
    text = text.replaceAll('()', '').replaceAll('[]', '').replaceAll('{}', '')
  } while (text !== previous)
  return text.length === 0
}
