def longest_consecutive_run(numbers: list[int]) -> int:
    values = set(numbers)
    best = 0
    for start in values:
        if start - 1 not in values:
            end = start + 1
            while end in values:
                end += 1
            best = max(best, end - start)
    return best
