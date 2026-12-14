using System;

public int EditDistance(string source, string target)
{
    var previous = new int[target.Length + 1];
    for (int j = 0; j <= target.Length; j++) previous[j] = j;
    for (int i = 1; i <= source.Length; i++)
    {
        var row = new int[target.Length + 1];
        row[0] = i;
        for (int j = 1; j <= target.Length; j++)
        {
            row[j] = source[i - 1] == target[j - 1]
                ? previous[j - 1]
                : 1 + Math.Min(previous[j - 1], Math.Min(previous[j], row[j - 1]));
        }
        previous = row;
    }
    return previous[target.Length];
}
