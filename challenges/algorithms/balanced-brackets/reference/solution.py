def is_balanced(text: str) -> bool:
    pairs = {')': '(', ']': '[', '}': '{'}
    stack = []
    for char in text:
        if char not in pairs:
            stack.append(char)
        elif not stack or stack.pop() != pairs[char]:
            return False
    return not stack
