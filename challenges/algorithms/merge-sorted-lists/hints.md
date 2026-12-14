1. The smallest value of the merged list is at the head of one of the two lists.
2. Keep a pointer into each list. Take the smaller head, attach it to the end of the result, and move that pointer on.
3. A placeholder node in front of the result saves special cases for the first node. When one list runs out, attach the rest of the other one in a single step.
