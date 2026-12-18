The water above a bar reaches the lower of the highest walls to its left and right. Looking only at its neighbours misses wide pools.

Start with a pointer at each end and two running maxima of zero. If the left maximum is smaller or equal, the right side already has a wall at least that high. A shorter bar on the left holds the difference. A taller one becomes the new wall and holds nothing, even if the opposite wall is lower. Move the left pointer inwards. When the right maximum is smaller, do the same on the right.

Visit the last remaining bar too. In `[8,0,8]` it can hold the entire pool. Each step settles one bar, so the scan takes O(n) time and O(1) extra space.
