// Plausible mistake: n + m − 2 × LCS allows only inserts and deletes, so a replace costs 2.
export function editDistance(source, target) {
  let previous = new Array(target.length + 1).fill(0)
  for (let i = 1; i <= source.length; i++) {
    const row = [0]
    for (let j = 1; j <= target.length; j++) {
      row[j] = source[i - 1] === target[j - 1] ? previous[j - 1] + 1 : Math.max(previous[j], row[j - 1])
    }
    previous = row
  }
  return source.length + target.length - 2 * previous[target.length]
}
