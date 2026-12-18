def max_subarray_sum(numbers: list[int]) -> int:
    best = ending = numbers[0]
    for value in numbers[1:]:
        ending = max(value, ending + value)
        best = max(best, ending)
    return best
