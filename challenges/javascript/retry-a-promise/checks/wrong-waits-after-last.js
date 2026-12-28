export async function retry(job, attempts, ms) {
  let last
  for (let i = 0; i < attempts; i++) {
    try {
      return await job()
    } catch (error) {
      last = error
      await new Promise((resolve) => setTimeout(resolve, ms))
    }
  }
  throw last
}
