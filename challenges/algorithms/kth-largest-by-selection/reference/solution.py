def kth_largest(numbers: list[int], k: int) -> int:
    import heapq
    return heapq.nlargest(k, numbers)[-1]
