// Plausible mistake: the first row and column start at 0, so an empty prefix is free.
export function editDistance(source, target) {
  let previous = new Array(target.length + 1).fill(0)
  for (let i = 1; i <= source.length; i++) {
    const row = [0]
    for (let j = 1; j <= target.length; j++) {
      row[j] =
        source[i - 1] === target[j - 1]
          ? previous[j - 1]
          : 1 + Math.min(previous[j - 1], previous[j], row[j - 1])
    }
    previous = row
  }
  return previous[target.length]
}
