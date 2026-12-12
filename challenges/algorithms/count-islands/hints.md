1. When you find a land cell you haven't counted yet, what should happen to the rest of its island?
2. Explore outwards from it (flood fill), marking every connected land cell as visited so it's never counted again.
3. Use your own stack or queue for the flood fill rather than recursion: one large island can be thousands of cells, and the runner allows only about 2,000 nested calls.
