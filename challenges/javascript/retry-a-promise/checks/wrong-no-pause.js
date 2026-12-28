export async function retry(job, attempts) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await job()
    } catch (error) {
      if (attempt === attempts) throw error
    }
  }
}
