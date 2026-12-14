// Without an end-of-word flag, contains says yes to the start of any word.
export class PrefixDictionary {
  constructor() {
    this.root = new Map()
  }

  add(word) {
    let node = this.root
    for (const letter of word) {
      if (!node.has(letter)) node.set(letter, new Map())
      node = node.get(letter)
    }
  }

  contains(word) {
    return this.hasPrefix(word)
  }

  hasPrefix(prefix) {
    let node = this.root
    for (const letter of prefix) {
      node = node.get(letter)
      if (!node) return false
    }
    return true
  }
}
