def level_order(root: TreeNode | None) -> list[list[int]]:
    level = [root] if root else []
    answer = []
    while level:
        answer.append([node.val for node in level])
        level = [child for node in level for child in (node.left, node.right) if child]
    return answer
