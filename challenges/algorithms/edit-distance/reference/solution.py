def edit_distance(source: str, target: str) -> int:
    previous = list(range(len(target) + 1))
    for i in range(1, len(source) + 1):
        row = [i] + [0] * len(target)
        for j in range(1, len(target) + 1):
            if source[i - 1] == target[j - 1]:
                row[j] = previous[j - 1]
            else:
                row[j] = 1 + min(previous[j - 1], previous[j], row[j - 1])
        previous = row
    return previous[len(target)]
