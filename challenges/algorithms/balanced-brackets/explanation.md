Scan left to right with a stack. Push each opening bracket. For each closing bracket, the stack must not be empty and the top must be the matching opener, so pop it; otherwise the text is unbalanced. After the scan, any brackets left on the stack were never closed, so the text is balanced only if the stack is empty. That's O(n) time and O(n) space in the worst case (all openers).

You can also push the closing bracket you expect when you see an opener. Then each closer must match the top of the stack directly.

Counting each kind of bracket isn't enough: `"{(})"` has matching counts but crosses. And forgetting the final empty-stack check lets `"((("` through.
