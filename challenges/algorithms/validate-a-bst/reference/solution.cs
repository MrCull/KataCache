using System;
using System.Collections.Generic;

public bool IsSearchTree(TreeNode? root)
{
    // long limits, so the smallest and largest int values are still allowed in the tree.
    var stack = new Stack<(TreeNode? Node, long Low, long High)>();
    stack.Push((root, long.MinValue, long.MaxValue));
    while (stack.Count > 0)
    {
        var (node, low, high) = stack.Pop();
        if (node == null) continue;
        if (node.val <= low || node.val >= high) return false;
        stack.Push((node.left, low, node.val));
        stack.Push((node.right, node.val, high));
    }
    return true;
}
