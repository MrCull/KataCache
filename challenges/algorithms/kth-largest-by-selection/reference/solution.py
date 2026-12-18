def kth_largest(numbers: list[int], k: int) -> int:
    values = numbers
    rank = k
    while True:
        pivot = values[len(values) // 2]
        larger = [v for v in values if v > pivot]
        smaller = [v for v in values if v < pivot]
        equal = len(values) - len(larger) - len(smaller)
        if rank <= len(larger):
            values = larger
        elif rank <= len(larger) + equal:
            return pivot
        else:
            rank -= len(larger) + equal
            values = smaller
