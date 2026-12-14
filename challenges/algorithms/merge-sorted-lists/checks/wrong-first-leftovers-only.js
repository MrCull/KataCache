// Plausible mistake: attaches what's left of first, but never what's left of second.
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
  tail.next = first
  return start.next
}
