def minimum_rooms(meetings: list[list[int]]) -> int:
    events = [(start, 1) for start, _ in meetings]
    events.extend((end, -1) for _, end in meetings)
    rooms = best = 0
    # At equal times, an end (-1) sorts before a start (+1).
    events.sort()
    for _, delta in events:
        rooms += delta
        best = max(best, rooms)
    return best
