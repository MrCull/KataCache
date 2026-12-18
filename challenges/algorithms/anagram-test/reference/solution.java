import java.util.*;

class Solution {
    public boolean isAnagram(String first, String second) {
        Map<Character, Integer> counts = new HashMap<>();
        for (char c : first.toCharArray()) counts.put(c, counts.getOrDefault(c, 0) + 1);
        for (char c : second.toCharArray()) counts.put(c, counts.getOrDefault(c, 0) - 1);
        for (int count : counts.values()) if (count != 0) return false;
        return true;
    }
}
