export function promiseAll<T>(values: (T | Promise<T>)[]): Promise<T[]> {
  return new Promise((resolve, reject) => {
    const results: T[] = []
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
