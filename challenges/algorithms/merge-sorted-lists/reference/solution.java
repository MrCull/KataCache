class Solution {
    public ListNode mergeSortedLists(ListNode first, ListNode second) {
        ListNode start = new ListNode(), tail = start;
        while (first != null && second != null) {
            if (first.val <= second.val) {
                tail.next = first;
                first = first.next;
            } else {
                tail.next = second;
                second = second.next;
            }
            tail = tail.next;
        }
        tail.next = first != null ? first : second;
        return start.next;
    }
}
