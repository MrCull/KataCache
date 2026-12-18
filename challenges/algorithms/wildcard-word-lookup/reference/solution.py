class WildcardDictionary:
    def __init__(self):
        self.root = {}

    def add(self, word: str) -> None:
        node = self.root
        for char in word:
            node = node.setdefault(char, {})
        node[None] = True  # Mark the end of a word separately from its children.

    def matches(self, pattern: str) -> bool:
        def search(node: dict, i: int) -> bool:
            if i == len(pattern):
                return None in node
            letter = pattern[i]
            if letter != '.':
                return letter in node and search(node[letter], i + 1)
            for key, child in node.items():
                if key is not None and search(child, i + 1):
                    return True
            return False

        return search(self.root, 0)
