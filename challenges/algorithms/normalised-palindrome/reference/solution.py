def is_normalised_palindrome(text: str) -> bool:
    def keep(c: str) -> bool:
        return c.isascii() and c.isalnum()

    left, right = 0, len(text) - 1
    while left < right:
        if not keep(text[left]):
            left += 1
        elif not keep(text[right]):
            right -= 1
        elif text[left].lower() != text[right].lower():
            return False
        else:
            left += 1
            right -= 1
    return True
