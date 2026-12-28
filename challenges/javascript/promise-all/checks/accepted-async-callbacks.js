export const promiseAll = (values) =>
  new Promise((resolve, reject) => {
    const results = new Array(values.length)
    let done = 0
    if (!values.length) return resolve([])
    values.forEach(async (value, i) => {
      try {
        results[i] = await value
        if (++done === values.length) resolve(results)
      } catch (error) {
        reject(error)
      }
    })
  })
