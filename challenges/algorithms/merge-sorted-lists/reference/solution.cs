using System;

public ListNode? MergeSortedLists(ListNode? first, ListNode? second)
{
    var start = new ListNode();
    var tail = start;
    while (first != null && second != null)
    {
        if (first.val <= second.val)
        {
            tail.next = first;
            first = first.next;
        }
        else
        {
            tail.next = second;
            second = second.next;
        }
        tail = tail.next;
    }
    tail.next = first ?? second;
    return start.next;
}
