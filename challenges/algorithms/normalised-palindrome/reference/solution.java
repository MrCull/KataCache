import java.util.*;

class Solution {
    public boolean isNormalisedPalindrome(String text) {
        StringBuilder clean = new StringBuilder();
        for (char c : text.toCharArray()) {
            boolean letter = (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z') || (c >= '0' && c <= '9');
            if (letter) clean.append(Character.toLowerCase(c));
        }
        String forward = clean.toString();
        return forward.equals(clean.reverse().toString());
    }
}
