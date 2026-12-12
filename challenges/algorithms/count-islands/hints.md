1. When you find a land cell you haven't counted yet, what should happen to the rest of its island?
2. Explore outwards from it (flood fill), marking every connected land cell as visited so it's never counted again.
3. Use your own stack or queue for the flood fill rather than deep recursion: one large island can be tens of thousands of cells.
