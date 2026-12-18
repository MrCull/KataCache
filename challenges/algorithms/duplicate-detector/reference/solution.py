def has_duplicate(numbers: list[int]) -> bool:
    seen = set()
    for n in numbers:
        if n in seen:
            return True
        seen.add(n)
    return False
