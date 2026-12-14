// At a dot, follows only the first child instead of trying each one.
export class WildcardDictionary {
  constructor() {
    this.root = { children: new Map(), isWord: false }
  }

  add(word) {
    let node = this.root
    for (const letter of word) {
      if (!node.children.has(letter)) node.children.set(letter, { children: new Map(), isWord: false })
      node = node.children.get(letter)
    }
    node.isWord = true
  }

  matches(pattern) {
    let node = this.root
    for (const letter of pattern) {
      node = letter === '.' ? node.children.values().next().value : node.children.get(letter)
      if (!node) return false
    }
    return node.isWord
  }
}
