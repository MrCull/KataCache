def days_until_warmer(temperatures: list[int]) -> list[int]:
    waiting = []
    days = [0] * len(temperatures)
    for i, temp in enumerate(temperatures):
        while waiting and temperatures[waiting[-1]] < temp:
            j = waiting.pop()
            days[j] = i - j
        waiting.append(i)
    return days
