def pair_sum(numbers: list[int], target: int) -> list[int]:
    positions = {}
    answer = []
    for i in range(len(numbers) - 1, -1, -1):
        other = target - numbers[i]
        if other in positions:
            answer = [i, positions[other]]
        positions[numbers[i]] = i
    return answer
