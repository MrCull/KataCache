using System;

public int LongestCommonSubsequence(string first, string second)
{
    var previous = new int[second.Length + 1];
    for (int i = 1; i <= first.Length; i++)
    {
        var row = new int[second.Length + 1];
        for (int j = 1; j <= second.Length; j++)
        {
            row[j] = first[i - 1] == second[j - 1]
                ? previous[j - 1] + 1
                : Math.Max(previous[j], row[j - 1]);
        }
        previous = row;
    }
    return previous[second.Length];
}
