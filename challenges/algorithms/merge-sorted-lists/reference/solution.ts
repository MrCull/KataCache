export function mergeSortedLists(first: ListNode | null, second: ListNode | null): ListNode | null {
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
  tail.next = first ?? second
  return start.next
}
