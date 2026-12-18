import java.util.*;

class Solution {
    public int rotatedMinimum(int[] numbers) {
        int left = 0, right = numbers.length - 1;
        while (left < right) {
            int mid = (left + right) >>> 1;
            if (numbers[mid] > numbers[right]) left = mid + 1;
            else right = mid;
        }
        return numbers[left];
    }
}
