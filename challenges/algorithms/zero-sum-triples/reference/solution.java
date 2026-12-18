import java.util.*;

class Solution {
    public int[][] zeroSumTriples(int[] numbers) {
        Arrays.sort(numbers);
        List<int[]> triples = new ArrayList<>();
        for (int i = 0; i < numbers.length - 2; i++) {
            if (numbers[i] > 0) break;
            if (i > 0 && numbers[i] == numbers[i - 1]) continue;
            int left = i + 1, right = numbers.length - 1;
            while (left < right) {
                int total = numbers[i] + numbers[left] + numbers[right];
                if (total < 0) left++;
                else if (total > 0) right--;
                else {
                    triples.add(new int[] {numbers[i], numbers[left], numbers[right]});
                    left++;
                    right--;
                    while (left < right && numbers[left] == numbers[left - 1]) left++;
                }
            }
        }
        return triples.toArray(new int[0][]);
    }
}
