import java.util.*;

class Solution {
    public boolean isSearchTree(TreeNode root) {
        Deque<TreeNode> stack = new ArrayDeque<>();
        Integer previous = null;
        while (!stack.isEmpty() || root != null) {
            while (root != null) {
                stack.push(root);
                root = root.left;
            }
            root = stack.pop();
            if (previous != null && root.val <= previous) return false;
            previous = root.val;
            root = root.right;
        }
        return true;
    }
}
