def reverse_list(head: ListNode | None) -> ListNode | None:
    previous = None
    while head:
        following = head.next
        head.next = previous
        previous = head
        head = following
    return previous
