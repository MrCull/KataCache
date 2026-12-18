def merge_sorted_lists(first: ListNode | None, second: ListNode | None) -> ListNode | None:
    tail = dummy = ListNode(0)
    while first and second:
        if first.val <= second.val:
            tail.next, first = first, first.next
        else:
            tail.next, second = second, second.next
        tail = tail.next
    tail.next = first or second
    return dummy.next
