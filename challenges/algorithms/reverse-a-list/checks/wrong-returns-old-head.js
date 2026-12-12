// Plausible mistake: reverses correctly but returns the old head (now the tail).
export function reverseList(head) {
  let previous = null
  let current = head
  while (current !== null) {
    const next = current.next
    current.next = previous
    previous = current
    current = next
  }
  return head
}
