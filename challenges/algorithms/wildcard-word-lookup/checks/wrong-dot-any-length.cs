using System;
using System.Collections.Generic;
using System.Text.RegularExpressions;

// Turns each dot into ".*", so a dot can stand for any number of letters.
public class WildcardDictionary
{
    private readonly HashSet<string> words = new();

    public WildcardDictionary()
    {
    }

    public void Add(string word) => words.Add(word);

    public bool Matches(string pattern)
    {
        var regex = new Regex("^" + pattern.Replace(".", ".*") + "$");
        foreach (var word in words)
            if (regex.IsMatch(word)) return true;
        return false;
    }
}
