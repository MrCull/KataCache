import heapq


def propagation_delay(node_count: int, links: list[list[int]], start: int) -> int:
    outgoing = [[] for _ in range(node_count)]
    for source, target, delay in links:
        outgoing[source].append((target, delay))

    arrival = [float('inf')] * node_count
    arrival[start] = 0
    queue = [(0, start)]
    while queue:
        time, node = heapq.heappop(queue)
        if time > arrival[node]:
            continue  # A faster route has already reached this node.
        for target, delay in outgoing[node]:
            candidate = time + delay
            if candidate < arrival[target]:
                arrival[target] = candidate
                heapq.heappush(queue, (candidate, target))

    last = max(arrival)
    return -1 if last == float('inf') else last
