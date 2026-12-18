def longest_consecutive_run(numbers: list[int]) -> int:
    present = set(numbers)
    best = 0
    for start in present:
        if start - 1 in present:
            continue
        length = 1
        while start + length in present:
            length += 1
        best = max(best, length)
    return best
