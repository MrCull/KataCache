// Plausible mistake: stops when either list runs out, losing the rest of the other.
export function mergeSortedLists(first, second) {
  const start = new ListNode()
  let tail = start
  while (first && second) {
    if (first.val <= second.val) {
      tail.next = first
      first = first.next
    } else {
      tail.next = second
      second = second.next
    }
    tail = tail.next
  }
  tail.next = null
  return start.next
}
