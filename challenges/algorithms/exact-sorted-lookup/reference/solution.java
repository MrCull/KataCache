import java.util.*;

class Solution {
    public int findIndex(int[] sorted, int target) {
        int low = 0, high = sorted.length;
        // The first position whose value is at least the target.
        while (low < high) {
            int mid = (low + high) >>> 1;
            if (sorted[mid] < target) low = mid + 1;
            else high = mid;
        }
        return low < sorted.length && sorted[low] == target ? low : -1;
    }
}
