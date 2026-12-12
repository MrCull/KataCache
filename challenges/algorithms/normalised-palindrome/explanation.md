Use two pointers, `left` at the start and `right` at the end. Move `left` forward past any character that isn't a letter or digit, and move `right` backward the same way. Then compare the two characters case-insensitively: if they differ, the text isn't a palindrome. Otherwise step both pointers inwards and repeat until they meet. That's O(n) time and O(1) extra space.

Building a normalised copy and comparing it with its reverse is simpler to write and also O(n) time, but it uses O(n) extra memory.

Common slips: forgetting that digits count (so `"0P"` wrongly passes), removing spaces but not punctuation, and comparing without ignoring case.
