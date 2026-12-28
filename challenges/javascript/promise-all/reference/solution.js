export function promiseAll(values) {
  return new Promise((resolve, reject) => {
    const results = []
    let left = values.length
    if (left === 0) resolve(results)
    values.forEach((value, i) => {
      Promise.resolve(value).then((result) => {
        results[i] = result
        left--
        if (left === 0) resolve(results)
      }, reject)
    })
  })
}
