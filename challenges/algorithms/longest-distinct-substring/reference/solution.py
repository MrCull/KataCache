def longest_distinct_run(text: str) -> int:
    last_seen = {}
    left = 0
    best = 0
    for right, ch in enumerate(text):
        if last_seen.get(ch, -1) >= left:
            left = last_seen[ch] + 1
        last_seen[ch] = right
        best = max(best, right - left + 1)
    return best
