def count_ways(steps: int) -> int:
    previous, current = 1, 1
    for _ in range(2, steps + 1):
        previous, current = current, previous + current
    return current
