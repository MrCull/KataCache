def propagation_delay(node_count: int, links: list[list[int]], start: int) -> int:
    import heapq
    edges = [[] for _ in range(node_count)]
    for a, b, delay in links:
        edges[a].append((b, delay))
    queue = [(0, start)]
    seen = set()
    while queue:
        time, node = heapq.heappop(queue)
        if node in seen:
            continue
        seen.add(node)
        if len(seen) == node_count:
            return time
        for other, delay in edges[node]:
            if other not in seen:
                heapq.heappush(queue, (time + delay, other))
    return -1
