def pair_sum(numbers: list[int], target: int) -> list[int]:
    # Walk from the end, so the last pair found has the smallest i, then the smallest j.
    nearest = {}
    pair = []
    for i in range(len(numbers) - 1, -1, -1):
        j = nearest.get(target - numbers[i])
        if j is not None:
            pair = [i, j]
        nearest[numbers[i]] = i
    return pair
