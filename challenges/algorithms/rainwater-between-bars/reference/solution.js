/** @param {number[]} heights */
export function rainwater(heights) {
  let left = 0
  let right = heights.length - 1
  let leftWall = 0
  let rightWall = 0
  let total = 0
  while (left <= right) {
    if (leftWall <= rightWall) {
      const bar = heights[left++]
      leftWall = Math.max(leftWall, bar)
      total += leftWall - bar
    } else {
      const bar = heights[right--]
      rightWall = Math.max(rightWall, bar)
      total += rightWall - bar
    }
  }
  return total
}
