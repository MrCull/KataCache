def rainwater(heights: list[int]) -> int:
    left, right = 0, len(heights) - 1
    left_wall = right_wall = 0
    total = 0
    while left <= right:
        if left_wall <= right_wall:
            bar = heights[left]
            left += 1
            left_wall = max(left_wall, bar)
            total += left_wall - bar
        else:
            bar = heights[right]
            right -= 1
            right_wall = max(right_wall, bar)
            total += right_wall - bar
    return total
