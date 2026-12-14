// Plausible mistake: uses amount + 1 as "impossible" but forgets to turn it into -1.
export function fewestCoins(coins, amount) {
  const fewest = new Array(amount + 1).fill(amount + 1)
  fewest[0] = 0
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) if (c <= a) fewest[a] = Math.min(fewest[a], fewest[a - c] + 1)
  }
  return fewest[amount]
}
