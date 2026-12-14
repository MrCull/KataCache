// Forgets the end-of-word check, so a pattern can match the start of a longer word.
export class WildcardDictionary {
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

  matches(pattern) {
    const search = (node, i) => {
      if (i === pattern.length) return true
      if (pattern[i] !== '.') return node.has(pattern[i]) && search(node.get(pattern[i]), i + 1)
      for (const child of node.values()) if (search(child, i + 1)) return true
      return false
    }
    return search(this.root, 0)
  }
}
