export function promiseAll(values) {
  return new Promise((resolve, reject) => {
    const results = []
    let left = values.length
    values.forEach((value, i) =>
      Promise.resolve(value).then((result) => {
        results[i] = result
        if (--left === 0) resolve(results)
      }, reject),
    )
  })
}
