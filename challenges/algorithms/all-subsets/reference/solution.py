def all_subsets(numbers: list[int]) -> list[list[int]]:
    values = sorted(numbers)
    subsets = []
    current = []

    def choose(i: int) -> None:
        if i == len(values):
            subsets.append(current[:])
            return
        current.append(values[i])
        choose(i + 1)
        current.pop()
        choose(i + 1)

    choose(0)
    return sorted(subsets, key=lambda subset: (len(subset), subset))
