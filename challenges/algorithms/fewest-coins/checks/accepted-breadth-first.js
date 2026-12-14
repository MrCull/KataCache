// Another correct approach: breadth-first search over amounts, one more coin per layer.
export function fewestCoins(coins, amount) {
  if (amount === 0) return 0
  const seen = new Array(amount + 1).fill(false)
  seen[0] = true
  let layer = [0]
  for (let count = 1; layer.length > 0; count++) {
    const next = []
    for (const made of layer) {
      for (const c of coins) {
        const total = made + c
        if (total === amount) return count
        if (total < amount && !seen[total]) {
          seen[total] = true
          next.push(total)
        }
      }
    }
    layer = next
  }
  return -1
}
