def minimum_rooms(meetings: list[list[int]]) -> int:
    starts = sorted(m[0] for m in meetings)
    ends = sorted(m[1] for m in meetings)
    ended = 0
    rooms = 0
    for i, start in enumerate(starts):
        while ends[ended] <= start:
            ended += 1
        rooms = max(rooms, i + 1 - ended)
    return rooms
