export function reverseList(head: ListNode | null): ListNode | null {
  let previous: ListNode | null = null
  let current = head
  while (current !== null) {
    const next: ListNode | null = current.next
    current.next = previous
    previous = current
    current = next
  }
  return previous
}
