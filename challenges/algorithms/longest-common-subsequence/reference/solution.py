def longest_common_subsequence(first: str, second: str) -> int:
    row = [0] * (len(second) + 1)
    for a in first:
        previous, row = row, [0]
        for j, b in enumerate(second, 1):
            row.append(previous[j-1] + 1 if a == b else max(previous[j], row[-1]))
    return row[-1]
