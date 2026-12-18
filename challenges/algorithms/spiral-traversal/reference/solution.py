def spiral_order(grid: list[list[int]]) -> list[int]:
    out = []
    if not grid:
        return out
    top, bottom = 0, len(grid) - 1
    left, right = 0, len(grid[0]) - 1
    while top <= bottom and left <= right:
        out.extend(grid[top][c] for c in range(left, right + 1))
        top += 1
        out.extend(grid[r][right] for r in range(top, bottom + 1))
        right -= 1
        if top <= bottom:
            out.extend(grid[bottom][c] for c in range(right, left - 1, -1))
            bottom -= 1
        if left <= right:
            out.extend(grid[r][left] for r in range(bottom, top - 1, -1))
            left += 1
    return out
