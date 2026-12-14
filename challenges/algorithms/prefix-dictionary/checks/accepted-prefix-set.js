// Stores every prefix of every word in a set: more memory, but correct.
export class PrefixDictionary {
  constructor() {
    this.words = new Set()
    this.prefixes = new Set()
  }

  add(word) {
    this.words.add(word)
    for (let i = 1; i <= word.length; i++) this.prefixes.add(word.slice(0, i))
  }

  contains(word) {
    return this.words.has(word)
  }

  hasPrefix(prefix) {
    return this.prefixes.has(prefix)
  }
}
