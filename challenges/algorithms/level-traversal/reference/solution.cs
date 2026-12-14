using System;
using System.Collections.Generic;

public int[][] LevelOrder(TreeNode? root)
{
    var levels = new List<int[]>();
    var queue = new Queue<TreeNode>();
    if (root != null) queue.Enqueue(root);
    while (queue.Count > 0)
    {
        int width = queue.Count;
        var values = new int[width];
        for (int i = 0; i < width; i++)
        {
            var node = queue.Dequeue();
            values[i] = node.val;
            if (node.left != null) queue.Enqueue(node.left);
            if (node.right != null) queue.Enqueue(node.right);
        }
        levels.Add(values);
    }
    return levels.ToArray();
}
