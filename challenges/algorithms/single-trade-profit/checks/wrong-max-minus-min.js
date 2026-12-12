// Plausible mistake: ignores that the purchase must come before the sale.
export function bestProfit(prices) {
  if (prices.length === 0) return 0
  return Math.max(...prices) - Math.min(...prices)
}
