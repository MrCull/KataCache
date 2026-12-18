def rotate_clockwise(grid: list[list[int]]) -> list[list[int]]:
    n = len(grid)
    return [[grid[n - 1 - c][r] for c in range(n)] for r in range(n)]
