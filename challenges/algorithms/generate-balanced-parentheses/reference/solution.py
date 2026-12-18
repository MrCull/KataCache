def balanced_parentheses(pairs: int) -> list[str]:
    results = []

    def build(text: str, opened: int, closed: int) -> None:
        if len(text) == 2 * pairs:
            results.append(text)
            return
        if opened < pairs:
            build(text + "(", opened + 1, closed)
        if closed < opened:
            build(text + ")", opened, closed + 1)

    build("", 0, 0)
    return results
