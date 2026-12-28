export const debounce = (fn, ms) => (...args) => {
  setTimeout(() => fn(...args), ms)
}
