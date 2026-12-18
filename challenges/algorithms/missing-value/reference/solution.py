def missing_value(numbers: list[int]) -> int:
    missing = len(numbers)
    for i, n in enumerate(numbers):
        missing ^= i ^ n
    return missing
