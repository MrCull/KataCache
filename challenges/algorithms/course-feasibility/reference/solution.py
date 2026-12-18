def can_finish_all(course_count: int, prerequisites: list[list[int]]) -> bool:
    waiting = [[] for _ in range(course_count)]
    needs = [0] * course_count
    for course, before in prerequisites:
        waiting[before].append(course)
        needs[course] += 1
    ready = [c for c in range(course_count) if needs[c] == 0]
    taken = 0
    while ready:
        done = ready.pop()
        taken += 1
        for nxt in waiting[done]:
            needs[nxt] -= 1
            if needs[nxt] == 0:
                ready.append(nxt)
    return taken == course_count
