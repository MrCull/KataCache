def find_index(sorted: list[int], target: int) -> int:
    from bisect import bisect_left
    i = bisect_left(sorted, target)
    return i if i < len(sorted) and sorted[i] == target else -1
