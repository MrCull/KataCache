export const retry = (job, attempts, ms) =>
  job().catch((error) => {
    if (attempts <= 1) throw error
    return new Promise((resolve) => setTimeout(resolve, ms)).then(() => retry(job, attempts - 1, ms))
  })
