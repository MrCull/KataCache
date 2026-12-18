class PrefixDictionary:
    def __init__(self):
        self.root = {}

    def add(self, word: str) -> None:
        node = self.root
        for char in word:
            node = node.setdefault(char, {})
        node[None] = True

    def find(self, text):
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
        return bool(self.find(prefix))
