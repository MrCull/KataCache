export function promiseAll(values) {
  return new Promise((resolve, reject) => {
    const results = []
    if (!values.length) resolve(results)
    for (const value of values)
      Promise.resolve(value).then((result) => {
        results.push(result)
        if (results.length === values.length) resolve(results)
      }, reject)
  })
}
