Walk from right to left. At each index `i`, look up `target - numbers[i]` in a map of values to indices. Check before storing `numbers[i]` so you can never pair an entry with itself.

- Store the current index even if the value is already in the map. That keeps the nearest matching `j` to the right. For `[0,0,0]` and target `0`, this gives `[0,1]`.
- Replace the answer on every match. The last match has the smallest `i`. For `[1,2,3,4]` and target `5`, the scan finds `[1,2]` first, then replaces it with `[0,3]`.

If there is no match, the answer stays empty. One lookup and one update per entry take O(n) time on average, with O(n) extra space.
