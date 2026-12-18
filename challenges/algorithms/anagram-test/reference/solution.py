def is_anagram(first: str, second: str) -> bool:
    if len(first) != len(second):
        return False
    counts = [0] * 26
    for a, b in zip(first, second):
        counts[ord(a) - 97] += 1
        counts[ord(b) - 97] -= 1
    return all(c == 0 for c in counts)
