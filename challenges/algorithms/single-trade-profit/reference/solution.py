def best_profit(prices: list[int]) -> int:
    best = 0
    low = float('inf')
    for price in prices:
        best = max(best, price - low)
        low = min(low, price)
    return best
