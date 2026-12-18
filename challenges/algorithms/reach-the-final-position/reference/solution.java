import java.util.*;

class Solution {
    public boolean canReachEnd(int[] jumps) {
        int furthest = 0;
        for (int i = 0; i < jumps.length; i++) {
            if (i > furthest) return false;
            furthest = Math.max(furthest, i + jumps[i]);
        }
        return true;
    }
}
