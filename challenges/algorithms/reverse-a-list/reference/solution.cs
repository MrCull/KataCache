using System;

public ListNode? ReverseList(ListNode? head)
{
    ListNode? previous = null, current = head;
    while (current != null)
    {
        var next = current.next;
        current.next = previous;
        previous = current;
        current = next;
    }
    return previous;
}
