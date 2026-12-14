using System;
using System.Collections.Generic;

public string[] BalancedParentheses(int pairs)
{
    var results = new List<string>();
    Build("", 0, 0, pairs, results);
    return results.ToArray();
}

private static void Build(string text, int open, int close, int pairs, List<string> results)
{
    if (text.Length == 2 * pairs)
    {
        results.Add(text);
        return;
    }
    if (open < pairs) Build(text + "(", open + 1, close, pairs, results);
    if (close < open) Build(text + ")", open, close + 1, pairs, results);
}
