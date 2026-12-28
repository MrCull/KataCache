export async function retry(job, attempts, ms) {
  let first
  for (let i = 1; i <= attempts; i++) {
    try {
      return await job()
    } catch (error) {
      first ??= error
      if (i < attempts) await new Promise((resolve) => setTimeout(resolve, ms))
    }
  }
  throw first
}
