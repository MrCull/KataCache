// Plausible mistake: only considers selling the day after buying.
export function bestProfit(prices) {
  let best = 0
  for (let i = 1; i < prices.length; i++) best = Math.max(best, prices[i] - prices[i - 1])
  return best
}
