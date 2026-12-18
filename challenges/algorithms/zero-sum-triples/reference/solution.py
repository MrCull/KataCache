def zero_sum_triples(numbers: list[int]) -> list[list[int]]:
    values = sorted(numbers)
    triples = []
    for i, first in enumerate(values):
        if i and first == values[i - 1]:
            continue
        left, right = i + 1, len(values) - 1
        while left < right:
            total = first + values[left] + values[right]
            if total < 0:
                left += 1
            elif total > 0:
                right -= 1
            else:
                triples.append([first, values[left], values[right]])
                left += 1
                right -= 1
                while left < right and values[left] == values[left - 1]:
                    left += 1
    return triples
