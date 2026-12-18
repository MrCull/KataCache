class PrefixDictionary:
    def __init__(self):
        self.root = {}

    def add(self, word: str) -> None:
        node = self.root
        for char in word:
            node = node.setdefault(char, {})
        # None marks a complete word and cannot clash with a letter.
        node[None] = True

    def find(self, text: str) -> dict | None:
        node = self.root
        for char in text:
            if char not in node:
                return None
            node = node[char]
        return node

    def contains(self, word: str) -> bool:
        node = self.find(word)
        return node is not None and None in node

    def has_prefix(self, prefix: str) -> bool:
        return self.find(prefix) is not None
