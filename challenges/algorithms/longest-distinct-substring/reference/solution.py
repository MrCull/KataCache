def longest_distinct_run(text: str) -> int:
    last = {}
    start = best = 0
    for i, char in enumerate(text):
        start = max(start, last.get(char, -1) + 1)
        best = max(best, i - start + 1)
        last[char] = i
    return best
