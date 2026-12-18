import heapq


def propagation_delay(node_count: int, links: list[list[int]], start: int) -> int:
    outgoing = [[] for _ in range(node_count)]
    for source, to, delay in links:
        outgoing[source].append((to, delay))
    arrival = {}
    queue = [(0, start)]
    while queue:
        time, node = heapq.heappop(queue)
        if node in arrival:
            continue
        arrival[node] = time
        for to, delay in outgoing[node]:
            if to not in arrival:
                heapq.heappush(queue, (time + delay, to))
    return max(arrival.values()) if len(arrival) == node_count else -1
