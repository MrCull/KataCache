export const debounce = (fn, ms) => (...args) => {
  let timer = null
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => fn(...args), ms)
  return timer
}
