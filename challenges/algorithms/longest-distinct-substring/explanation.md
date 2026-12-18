Use a sliding window `[left, right]` with no repeated characters, and a map from each character to the position where it was last seen. For each `right`, if the character was last seen at or after `left`, it's inside the window, so move `left` to just past that position. Then record the character's new position and compare the window's length, `right − left + 1`, with the best so far.

Both edges only move forwards, so it's O(n) time, with O(1) extra space because the map holds at most 95 printable ASCII characters.

The tests catch these mistakes:

- Moving `left` to just past the last copy even when that copy is already outside the window. That moves the window backwards and lets a repeat back in (`left-edge-never-moves-back`: in `"abba"`, reading the last `a` must not move `left` back to position 1).
- Starting the window again after the repeat, and forgetting the characters between the earlier copy and the repeat (`restart-loses-characters`).
- Counting the distinct characters in the whole text instead of in one unbroken run (`distinct-but-apart`).
