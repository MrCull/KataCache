import heapq


class KthLargestTracker:
    def __init__(self, k: int, values: list[int]):
        self.k = k
        # A min-heap of the k largest numbers so far: heap[0] is the kth largest.
        self.heap = []
        for value in values:
            self.offer(value)

    def add(self, value: int) -> int:
        self.offer(value)
        return self.heap[0]

    def offer(self, value: int) -> None:
        heapq.heappush(self.heap, value)
        if len(self.heap) > self.k:
            heapq.heappop(self.heap)
