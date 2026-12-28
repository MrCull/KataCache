export async function retry(job, attempts, ms) {
  for (let left = attempts; ; left--) {
    try {
      return await job()
    } catch (error) {
      if (left === 0) throw error
      await new Promise((resolve) => setTimeout(resolve, ms))
    }
  }
}
