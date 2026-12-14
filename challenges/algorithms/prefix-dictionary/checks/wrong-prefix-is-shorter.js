// Treats a word as not starting with itself.
export class PrefixDictionary {
  constructor() {
    this.words = new Set()
  }

  add(word) {
    this.words.add(word)
  }

  contains(word) {
    return this.words.has(word)
  }

  hasPrefix(prefix) {
    for (const word of this.words) if (word.length > prefix.length && word.startsWith(prefix)) return true
    return false
  }
}
