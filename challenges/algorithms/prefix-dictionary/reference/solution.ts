type TrieNode = { children: Map<string, TrieNode>; isWord: boolean }

export class PrefixDictionary {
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

  contains(word: string): boolean {
    return this.find(word)?.isWord ?? false
  }

  hasPrefix(prefix: string): boolean {
    return this.find(prefix) !== null
  }

  /** The node at the end of `text`'s path, or null if no word starts with it. */
  private find(text: string): TrieNode | null {
    let node: TrieNode | undefined = this.root
    for (const letter of text) {
      node = node.children.get(letter)
      if (!node) return null
    }
    return node
  }
}
