def spiral_order(grid: list[list[int]]) -> list[int]:
    top, bottom = 0, len(grid)
    left, right = 0, len(grid[0]) if grid else 0
    result = []
    while top < bottom and left < right:
        result.extend(grid[top][left:right])
        top += 1
        right -= 1
        result.extend(grid[i][right] for i in range(top, bottom))
        if top < bottom:
            bottom -= 1
            result.extend(reversed(grid[bottom][left:right]))
        if left < right:
            result.extend(grid[i][left] for i in reversed(range(top, bottom)))
            left += 1
    return result
