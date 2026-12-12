// Plausible mistake: overwrites next before saving it, so the walk stops after one node.
export function reverseList(head) {
  let previous = null
  let current = head
  while (current !== null) {
    current.next = previous
    previous = current
    current = current.next
  }
  return previous
}
