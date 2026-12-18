def unpaired_value(numbers: list[int]) -> int:
    result = 0
    for n in numbers:
        result ^= n
    return result
