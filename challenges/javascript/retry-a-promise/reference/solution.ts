export async function retry<T>(job: () => Promise<T>, attempts: number, ms: number): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await job()
    } catch (error) {
      if (attempt === attempts) throw error
      await new Promise((resolve) => setTimeout(resolve, ms))
    }
  }
}
