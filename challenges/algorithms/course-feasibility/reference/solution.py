def can_finish_all(course_count: int, prerequisites: list[list[int]]) -> bool:
    outgoing = [[] for _ in range(course_count)]
    pending = [0] * course_count
    for course, before in prerequisites:
        outgoing[before].append(course)
        pending[course] += 1
    ready = [i for i, count in enumerate(pending) if count == 0]
    finished = 0
    while ready:
        finished += 1
        for course in outgoing[ready.pop()]:
            pending[course] -= 1
            if pending[course] == 0:
                ready.append(course)
    return finished == course_count
