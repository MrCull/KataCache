export async function runLimited(jobs, limit) {
  const running = new Set()
  const all = []
  for (const job of jobs) {
    const promise = job()
    all.push(promise)
    running.add(promise)
    promise.then(() => running.delete(promise), () => {})
    if (running.size >= limit) await Promise.race(running)
  }
  return Promise.all(all)
}
