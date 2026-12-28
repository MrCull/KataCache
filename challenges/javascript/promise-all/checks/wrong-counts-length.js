export function promiseAll(values) {
  return new Promise((resolve, reject) => {
    const results = []
    if (!values.length) resolve(results)
    values.forEach((value, i) =>
      Promise.resolve(value).then((result) => {
        results[i] = result
        if (results.length === values.length) resolve(results)
      }, reject),
    )
  })
}
