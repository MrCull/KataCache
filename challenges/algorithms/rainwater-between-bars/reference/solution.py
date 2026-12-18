def rainwater(heights: list[int]) -> int:
    left, right = 0, len(heights) - 1
    low = high = total = 0
    while left <= right:
        if low <= high:
            low = max(low, heights[left])
            total += low - heights[left]
            left += 1
        else:
            high = max(high, heights[right])
            total += high - heights[right]
            right -= 1
    return total
