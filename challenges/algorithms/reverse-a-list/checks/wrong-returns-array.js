// Plausible mistake: returns an array of values instead of list nodes.
export function reverseList(head) {
  const values = []
  for (let node = head; node; node = node.next) values.unshift(node.val)
  return values
}
