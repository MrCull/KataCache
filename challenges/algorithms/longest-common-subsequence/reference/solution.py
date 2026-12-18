def longest_common_subsequence(first: str, second: str) -> int:
    previous = [0] * (len(second) + 1)
    for i in range(1, len(first) + 1):
        row = [0] * (len(second) + 1)
        for j in range(1, len(second) + 1):
            if first[i - 1] == second[j - 1]:
                row[j] = previous[j - 1] + 1
            else:
                row[j] = max(previous[j], row[j - 1])
        previous = row
    return previous[len(second)]
