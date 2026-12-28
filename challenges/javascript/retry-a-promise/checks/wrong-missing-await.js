export async function retry(job, attempts, ms) {
  for (let attempt = 1; ; attempt++) {
    try {
      return job()
    } catch (error) {
      if (attempt === attempts) throw error
      await new Promise((resolve) => setTimeout(resolve, ms))
    }
  }
}
