using System;

public bool IsAnagram(string first, string second)
{
    if (first.Length != second.Length) return false;
    var counts = new int[26];
    for (int i = 0; i < first.Length; i++)
    {
        counts[first[i] - 'a']++;
        counts[second[i] - 'a']--;
    }
    foreach (int c in counts)
        if (c != 0) return false;
    return true;
}
