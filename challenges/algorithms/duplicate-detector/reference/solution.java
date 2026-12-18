import java.util.*;

class Solution {
    public boolean hasDuplicate(int[] numbers) {
        Set<Integer> seen = new HashSet<>();
        for (int n : numbers) if (!seen.add(n)) return true;
        return false;
    }
}
