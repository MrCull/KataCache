// Plausible mistake: starts from minus infinity, so a forced loss is reported.
export function bestProfit(prices) {
  let lowest = Infinity
  let best = -Infinity
  for (const price of prices) {
    best = Math.max(best, price - lowest)
    lowest = Math.min(lowest, price)
  }
  return Number.isFinite(best) ? best : 0
}
