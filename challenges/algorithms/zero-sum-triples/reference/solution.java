import java.util.*;

class Solution {
    public int[][] zeroSumTriples(int[] numbers) {
        int[] values = numbers.clone();
        Arrays.sort(values);
        List<int[]> triples = new ArrayList<>();
        for (int i = 0; i < values.length; i++) {
            if (i > 0 && values[i] == values[i - 1]) continue;
            int left = i + 1, right = values.length - 1;
            while (left < right) {
                int total = values[i] + values[left] + values[right];
                if (total < 0) left++;
                else if (total > 0) right--;
                else {
                    triples.add(new int[] {values[i], values[left++], values[right--]});
                    while (left < right && values[left] == values[left - 1]) left++;
                }
            }
        }
        return triples.toArray(new int[0][]);
    }
}
