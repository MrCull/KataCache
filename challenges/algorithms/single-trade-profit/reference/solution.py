def best_profit(prices: list[int]) -> int:
    best = 0
    lowest = None
    for price in prices:
        if lowest is not None:
            best = max(best, price - lowest)
        lowest = price if lowest is None else min(lowest, price)
    return best
