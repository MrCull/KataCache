// Another correct approach: the smaller head, followed by the merge of the rest.
export function mergeSortedLists(first, second) {
  if (!first) return second
  if (!second) return first
  if (first.val <= second.val) {
    first.next = mergeSortedLists(first.next, second)
    return first
  }
  second.next = mergeSortedLists(first, second.next)
  return second
}
