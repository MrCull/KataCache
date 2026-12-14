using System;
using System.Collections.Generic;

public int LongestDistinctRun(string text)
{
    var lastSeen = new Dictionary<char, int>();
    int left = 0, best = 0;
    for (int right = 0; right < text.Length; right++)
    {
        char ch = text[right];
        if (lastSeen.TryGetValue(ch, out int seen) && seen >= left)
            left = seen + 1;
        lastSeen[ch] = right;
        best = Math.Max(best, right - left + 1);
    }
    return best;
}
