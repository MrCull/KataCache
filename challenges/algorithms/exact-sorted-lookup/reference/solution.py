def find_index(sorted: list[int], target: int) -> int:
    low, high = 0, len(sorted) - 1
    while low <= high:
        mid = (low + high) // 2
        if sorted[mid] == target:
            return mid
        if sorted[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1
