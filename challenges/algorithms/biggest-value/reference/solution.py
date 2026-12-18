def biggest_value(numbers: list[int]) -> int:
    biggest = numbers[0]
    for n in numbers:
        if n > biggest:
            biggest = n
    return biggest
