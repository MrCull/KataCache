class MinimumStack:
    def __init__(self):
        # Each entry is a value and the minimum of it and everything below it.
        self.entries = []

    def push(self, value: int) -> None:
        smallest = min(value, self.entries[-1][1]) if self.entries else value
        self.entries.append((value, smallest))

    def pop(self) -> int:
        return self.entries.pop()[0]

    def peek(self) -> int:
        return self.entries[-1][0]

    def minimum(self) -> int:
        return self.entries[-1][1]
