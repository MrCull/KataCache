import java.util.*;

class Solution {
    public String[] balancedParentheses(int pairs) {
        List<String> answers = new ArrayList<>();
        build("", 0, 0, pairs, answers);
        return answers.toArray(new String[0]);
    }

    private void build(String prefix, int opened, int closed, int pairs, List<String> answers) {
        if (closed == pairs) {
            answers.add(prefix);
            return;
        }
        if (opened < pairs) build(prefix + "(", opened + 1, closed, pairs, answers);
        if (closed < opened) build(prefix + ")", opened, closed + 1, pairs, answers);
    }
}
