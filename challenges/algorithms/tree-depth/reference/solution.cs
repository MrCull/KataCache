using System;
using System.Collections.Generic;

public int TreeDepth(TreeNode? root)
{
    int depth = 0;
    var level = new List<TreeNode>();
    if (root != null) level.Add(root);
    while (level.Count > 0)
    {
        depth++;
        var next = new List<TreeNode>();
        foreach (var node in level)
        {
            if (node.left != null) next.Add(node.left);
            if (node.right != null) next.Add(node.right);
        }
        level = next;
    }
    return depth;
}
