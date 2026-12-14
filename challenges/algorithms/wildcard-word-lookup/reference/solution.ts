type TrieNode = { children: Map<string, TrieNode>; isWord: boolean }

export class WildcardDictionary {
  private readonly root: TrieNode = { children: new Map(), isWord: false }

  add(word: string): void {
    let node = this.root
    for (const letter of word) {
      let child = node.children.get(letter)
      if (!child) {
        child = { children: new Map(), isWord: false }
        node.children.set(letter, child)
      }
      node = child
    }
    node.isWord = true
  }

  matches(pattern: string): boolean {
    const search = (node: TrieNode, i: number): boolean => {
      if (i === pattern.length) return node.isWord
      const letter = pattern[i]!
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
