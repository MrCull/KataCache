def is_balanced(text: str) -> bool:
    opener = {")": "(", "]": "[", "}": "{"}
    stack = []
    for c in text:
        if c in opener:
            if not stack or stack.pop() != opener[c]:
                return False
        else:
            stack.append(c)
    return not stack
