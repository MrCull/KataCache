class WildcardDictionary:
    def __init__(self):
        self.root = {}

    def add(self, word: str) -> None:
        node = self.root
        for char in word:
            node = node.setdefault(char, {})
        node[None] = True

    def matches(self, pattern: str) -> bool:
        nodes = [self.root]
        for char in pattern:
            if char == '.':
                nodes = [child for node in nodes for key, child in node.items() if key is not None]
            else:
                nodes = [node[char] for node in nodes if char in node]
        return any(None in node for node in nodes)
