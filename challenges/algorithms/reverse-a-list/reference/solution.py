def reverse_list(head: ListNode | None) -> ListNode | None:
    previous = None
    current = head
    while current is not None:
        current.next, previous, current = previous, current, current.next
    return previous
