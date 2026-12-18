def is_normalised_palindrome(text: str) -> bool:
    clean = ''.join(c.lower() for c in text if c.isascii() and c.isalnum())
    return clean == clean[::-1]
