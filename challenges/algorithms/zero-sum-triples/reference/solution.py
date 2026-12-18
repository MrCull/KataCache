def zero_sum_triples(numbers: list[int]) -> list[list[int]]:
    numbers.sort()
    triples = []
    for i, first in enumerate(numbers):
        if first > 0:
            break
        if i and first == numbers[i - 1]:
            continue
        left, right = i + 1, len(numbers) - 1
        while left < right:
            total = first + numbers[left] + numbers[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                triples.append([first, numbers[left], numbers[right]])
                left += 1
                right -= 1
                while left < right and numbers[left] == numbers[left - 1]:
                    left += 1
    return triples
