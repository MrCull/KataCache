// Groups words by length and compares the pattern with each word of its length.
export class WildcardDictionary {
  constructor() {
    this.byLength = new Map()
  }

  add(word) {
    if (!this.byLength.has(word.length)) this.byLength.set(word.length, new Set())
    this.byLength.get(word.length).add(word)
  }

  matches(pattern) {
    for (const word of this.byLength.get(pattern.length) ?? []) {
      let ok = true
      for (let i = 0; i < word.length && ok; i++) ok = pattern[i] === '.' || pattern[i] === word[i]
      if (ok) return true
    }
    return false
  }
}
