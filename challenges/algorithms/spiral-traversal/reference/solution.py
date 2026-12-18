def spiral_order(grid: list[list[int]]) -> list[int]:
    if not grid:
        return []

    top, bottom = 0, len(grid) - 1
    left, right = 0, len(grid[0]) - 1
    result = []
    while top <= bottom and left <= right:
        result.extend(grid[top][c] for c in range(left, right + 1))
        top += 1
        result.extend(grid[r][right] for r in range(top, bottom + 1))
        right -= 1
        if top <= bottom:
            result.extend(grid[bottom][c] for c in range(right, left - 1, -1))
            bottom -= 1
        if left <= right:
            result.extend(grid[r][left] for r in range(bottom, top - 1, -1))
            left += 1
    return result
