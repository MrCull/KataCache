import java.util.*;

class Solution {
    public int[][] allSubsets(int[] numbers) {
        int[] ordered = numbers.clone();
        Arrays.sort(ordered);
        List<int[]> subsets = new ArrayList<>();
        // Smallest subsets first, each size in the order its positions appear.
        for (int size = 0; size <= ordered.length; size++) choose(ordered, size, 0, new int[size], 0, subsets);
        return subsets.toArray(new int[0][]);
    }

    private void choose(int[] values, int size, int from, int[] chosen, int count, List<int[]> subsets) {
        if (count == size) {
            subsets.add(chosen.clone());
            return;
        }
        for (int i = from; i <= values.length - (size - count); i++) {
            chosen[count] = values[i];
            choose(values, size, i + 1, chosen, count + 1, subsets);
        }
    }
}
