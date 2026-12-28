export function runLimited(jobs, limit) {
  return new Promise((resolve, reject) => {
    const results = []
    let next = 0
    let done = 0
    let failed = false
    if (jobs.length === 0) return resolve([])
    const start = () => {
      if (failed || next === jobs.length) return
      const i = next++
      jobs[i]().then((value) => {
        results[i] = value
        if (++done === jobs.length) resolve(results)
        else start()
      }, (error) => {
        failed = true
        reject(error)
      })
    }
    for (let i = 0; i < limit; i++) start()
  })
}
