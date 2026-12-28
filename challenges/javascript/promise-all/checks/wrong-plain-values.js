export function promiseAll(values) {
  return new Promise((resolve, reject) => {
    const results = []
    let left = values.length
    if (!left) resolve(results)
    values.forEach((value, i) =>
      value.then((result) => {
        results[i] = result
        if (--left === 0) resolve(results)
      }, reject),
    )
  })
}
