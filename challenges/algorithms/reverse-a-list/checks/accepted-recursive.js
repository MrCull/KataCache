// The natural recursive reversal must pass within the recursion budget.
export function reverseList(head) {
  if (head === null || head.next === null) return head
  const rest = reverseList(head.next)
  head.next.next = head
  head.next = null
  return rest
}
