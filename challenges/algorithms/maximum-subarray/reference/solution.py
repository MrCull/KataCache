def max_subarray_sum(numbers: list[int]) -> int:
    best = ending = numbers[0]
    for i in range(1, len(numbers)):
        value = numbers[i]
        ending = max(value, ending + value)
        best = max(best, ending)
    return best
