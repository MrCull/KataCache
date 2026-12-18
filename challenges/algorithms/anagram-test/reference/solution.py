def is_anagram(first: str, second: str) -> bool:
    from collections import Counter
    return Counter(first) == Counter(second)
