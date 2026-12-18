def can_reach_end(jumps: list[int]) -> bool:
    reach = 0
    for i, jump in enumerate(jumps):
        if i > reach:
            return False
        reach = max(reach, i + jump)
    return True
