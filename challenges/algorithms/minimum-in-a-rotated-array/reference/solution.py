def rotated_minimum(numbers: list[int]) -> int:
    low, high = 0, len(numbers) - 1
    while low < high:
        mid = (low + high) // 2
        if numbers[mid] > numbers[high]:
            low = mid + 1
        else:
            high = mid
    return numbers[low]
