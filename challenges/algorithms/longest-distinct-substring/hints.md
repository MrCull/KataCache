1. Think of a window over the text that never holds a repeated character. How should it move as you read each new character?
2. Grow the window on the right. When the new character is already inside the window, move the left edge past its earlier copy.
3. Remember where each character was last seen. The left edge only ever moves right: if the earlier copy is already outside the window, leave the edge where it is.
