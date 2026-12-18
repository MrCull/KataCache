def edit_distance(source: str, target: str) -> int:
    row = list(range(len(target) + 1))
    for i, left in enumerate(source, 1):
        previous, row = row, [i]
        for j, right in enumerate(target, 1):
            row.append(min(previous[j] + 1, row[-1] + 1,
                           previous[j - 1] + (left != right)))
    return row[-1]
