export async function runLimited(jobs, limit) {
  const results = []
  let next = 0
  const worker = async () => {
    while (next < jobs.length) {
      try {
        results.push(await jobs[next++]())
      } catch (error) {
        next = jobs.length
        throw error
      }
    }
  }
  await Promise.all(Array.from({ length: limit }, worker))
  return results
}
