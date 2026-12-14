export class PrefixDictionary {
  constructor() {
    this.root = { children: new Map(), isWord: false }
  }

  /**
   * @param {string} word
   * @returns {void}
   */
  add(word) {
    let node = this.root
    for (const letter of word) {
      if (!node.children.has(letter)) node.children.set(letter, { children: new Map(), isWord: false })
      node = node.children.get(letter)
    }
    node.isWord = true
  }

  /**
   * @param {string} word
   * @returns {boolean}
   */
  contains(word) {
    const node = this.find(word)
    return node !== null && node.isWord
  }

  /**
   * @param {string} prefix
   * @returns {boolean}
   */
  hasPrefix(prefix) {
    return this.find(prefix) !== null
  }

  /** The node at the end of `text`'s path, or null if no word starts with it. */
  find(text) {
    let node = this.root
    for (const letter of text) {
      node = node.children.get(letter)
      if (!node) return null
    }
    return node
  }
}
