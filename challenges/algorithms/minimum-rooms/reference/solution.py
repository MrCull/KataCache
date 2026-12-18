def minimum_rooms(meetings: list[list[int]]) -> int:
    events = [(start, 1) for start, end in meetings]
    events.extend((end, -1) for start, end in meetings)
    rooms = best = 0
    for _, delta in sorted(events):
        rooms += delta
        best = max(best, rooms)
    return best
