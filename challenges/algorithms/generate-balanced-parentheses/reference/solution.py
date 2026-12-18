def balanced_parentheses(pairs: int) -> list[str]:
    answers = []
    def build(prefix, opened, closed):
        if closed == pairs:
            answers.append(prefix)
            return
        if opened < pairs:
            build(prefix + '(', opened + 1, closed)
        if closed < opened:
            build(prefix + ')', opened, closed + 1)
    build('', 0, 0)
    return answers
