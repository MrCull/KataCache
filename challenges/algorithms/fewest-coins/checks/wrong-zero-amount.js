// Plausible mistake: treats 0 as "nothing to make" and reports it as impossible.
export function fewestCoins(coins, amount) {
  if (amount === 0) return -1
  const fewest = new Array(amount + 1).fill(Infinity)
  fewest[0] = 0
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) if (c <= a) fewest[a] = Math.min(fewest[a], fewest[a - c] + 1)
  }
  return fewest[amount] === Infinity ? -1 : fewest[amount]
}
