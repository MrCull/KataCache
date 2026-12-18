def all_subsets(numbers: list[int]) -> list[list[int]]:
    from itertools import combinations
    ordered = sorted(numbers)
    return [list(group) for size in range(len(ordered) + 1)
            for group in combinations(ordered, size)]
