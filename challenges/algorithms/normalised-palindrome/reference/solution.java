import java.util.*;

class Solution {
    public boolean isNormalisedPalindrome(String text) {
        int left = 0, right = text.length() - 1;
        while (left < right) {
            char a = text.charAt(left), b = text.charAt(right);
            if (!Character.isLetterOrDigit(a)) left++;
            else if (!Character.isLetterOrDigit(b)) right--;
            else if (Character.toLowerCase(a) != Character.toLowerCase(b)) return false;
            else {
                left++;
                right--;
            }
        }
        return true;
    }
}
