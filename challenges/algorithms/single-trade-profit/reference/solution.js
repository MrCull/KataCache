export function bestProfit(prices) {
  let lowest = Infinity
  let best = 0
  for (const price of prices) {
    best = Math.max(best, price - lowest)
    lowest = Math.min(lowest, price)
  }
  return best
}
