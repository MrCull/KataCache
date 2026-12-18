import heapq

class KthLargestTracker:
    def __init__(self, k: int, values: list[int]):
        self.k = k
        self.top = []
        for value in values:
            self.add(value)

    def add(self, value: int) -> int:
        heapq.heappush(self.top, value)
        if len(self.top) > self.k:
            heapq.heappop(self.top)
        return self.top[0]
