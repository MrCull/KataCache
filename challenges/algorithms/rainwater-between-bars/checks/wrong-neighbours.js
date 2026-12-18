export function rainwater(heights) {
  let total = 0
  for (let i = 1; i < heights.length - 1; i++) {
    const level = Math.min(heights[i - 1], heights[i + 1])
    total += Math.max(0, level - heights[i])
  }
  return total
}
