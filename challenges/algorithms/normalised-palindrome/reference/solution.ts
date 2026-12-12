export function isNormalisedPalindrome(text: string): boolean {
  const keep = (c: string) => /[A-Za-z0-9]/.test(c)
  let left = 0
  let right = text.length - 1
  while (left < right) {
    if (!keep(text[left]!)) left++
    else if (!keep(text[right]!)) right--
    else if (text[left]!.toLowerCase() !== text[right]!.toLowerCase()) return false
    else {
      left++
      right--
    }
  }
  return true
}
