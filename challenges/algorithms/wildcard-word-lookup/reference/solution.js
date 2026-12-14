export class WildcardDictionary {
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
   * @param {string} pattern
   * @returns {boolean}
   */
  matches(pattern) {
    const search = (node, i) => {
      if (i === pattern.length) return node.isWord
      const letter = pattern[i]
      if (letter !== '.') {
        const child = node.children.get(letter)
        return child !== undefined && search(child, i + 1)
      }
      for (const child of node.children.values()) if (search(child, i + 1)) return true
      return false
    }
    return search(this.root, 0)
  }
}
