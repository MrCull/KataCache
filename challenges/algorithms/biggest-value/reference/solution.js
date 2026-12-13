/**
 * @param {number[]} numbers
 * @returns {number}
 */
export function biggestValue(numbers) {
  let biggest = numbers[0]
  for (const n of numbers) if (n > biggest) biggest = n
  return biggest
}
