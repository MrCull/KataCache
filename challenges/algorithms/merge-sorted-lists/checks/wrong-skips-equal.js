// Plausible mistake: builds new nodes but skips a value equal to the last one added.
export function mergeSortedLists(first, second) {
  const start = new ListNode()
  let tail = start
  const add = (v) => {
    if (tail !== start && tail.val === v) return
    tail.next = new ListNode(v)
    tail = tail.next
  }
  while (first || second) {
    if (!second || (first && first.val <= second.val)) {
      add(first.val)
      first = first.next
    } else {
      add(second.val)
      second = second.next
    }
  }
  return start.next
}
