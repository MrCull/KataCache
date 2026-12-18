class PrefixDictionary:
    def __init__(self):
        # Each node maps a letter to the next node; "$" marks the end of a word.
        self.root = {}

    def add(self, word: str) -> None:
        node = self.root
        for letter in word:
            node = node.setdefault(letter, {})
        node["$"] = True

    def contains(self, word: str) -> bool:
        node = self.find(word)
        return node is not None and "$" in node

    def has_prefix(self, prefix: str) -> bool:
        return self.find(prefix) is not None

    def find(self, text: str) -> dict | None:
        node = self.root
        for letter in text:
            node = node.get(letter)
            if node is None:
                return None
        return node
