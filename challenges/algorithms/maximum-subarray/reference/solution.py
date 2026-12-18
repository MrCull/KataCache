def max_subarray_sum(numbers: list[int]) -> int:
    current = best = numbers[0]
    for n in numbers[1:]:
        current = max(n, current + n)
        best = max(best, current)
    return best
