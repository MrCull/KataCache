def count_ways(steps: int) -> int:
    a, b = 1, 1
    for _ in range(steps):
        a, b = b, a + b
    return a
