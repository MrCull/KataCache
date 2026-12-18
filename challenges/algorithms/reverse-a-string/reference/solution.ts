export function reverseText(text: string): string {
  const characters: string[] = []
  for (let i = text.length - 1; i >= 0; i--) characters.push(text[i])
  return characters.join('')
}
