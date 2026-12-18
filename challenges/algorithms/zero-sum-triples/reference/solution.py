def zero_sum_triples(numbers: list[int]) -> list[list[int]]:
    values = sorted(numbers)
    triples = []
    for i in range(len(values) - 2):
        if i > 0 and values[i] == values[i - 1]:
            continue
        low, high = i + 1, len(values) - 1
        while low < high:
            total = values[i] + values[low] + values[high]
            if total < 0:
                low += 1
            elif total > 0:
                high -= 1
            else:
                triples.append([values[i], values[low], values[high]])
                matched = values[low]
                while low < high and values[low] == matched:
                    low += 1
                high -= 1
    return triples
