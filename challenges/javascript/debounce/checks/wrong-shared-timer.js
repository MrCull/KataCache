let timer
export const debounce = (fn, ms) => (...args) => {
  clearTimeout(timer)
  timer = setTimeout(() => fn(...args), ms)
}
