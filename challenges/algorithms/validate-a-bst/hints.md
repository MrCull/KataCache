1. Checking each node against its own children isn't enough. Which other nodes limit the values allowed below it?
2. Every node has a range of allowed values, set by the ancestors where the path turned left or right. Going left lowers the upper limit; going right raises the lower limit.
3. Pass the limits down as you visit nodes, starting with no limits at all. Or read the values in order (left subtree, node, right subtree) and check that each one is larger than the one before.
