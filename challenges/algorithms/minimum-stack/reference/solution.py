class MinimumStack:
    def __init__(self):
        self.stack = []

    def push(self, value: int) -> None:
        smallest = min(value, self.minimum()) if self.stack else value
        self.stack.append((value, smallest))

    def pop(self) -> int:
        return self.stack.pop()[0]

    def peek(self) -> int:
        return self.stack[-1][0]

    def minimum(self) -> int:
        return self.stack[-1][1]
