class WildcardDictionary:
    def __init__(self):
        # Each node maps a letter to the next node; "$" marks the end of a word.
        self.root = {}

    def add(self, word: str) -> None:
        node = self.root
        for letter in word:
            node = node.setdefault(letter, {})
        node["$"] = True

    def matches(self, pattern: str) -> bool:
        def search(node: dict, i: int) -> bool:
            if i == len(pattern):
                return "$" in node
            letter = pattern[i]
            if letter != ".":
                return letter in node and search(node[letter], i + 1)
            return any(search(child, i + 1) for key, child in node.items() if key != "$")

        return search(self.root, 0)
