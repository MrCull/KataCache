import heapq

def kth_largest(numbers: list[int], k: int) -> int:
    top = []
    for value in numbers:
        heapq.heappush(top, value)
        if len(top) > k:
            heapq.heappop(top)
    return top[0]
