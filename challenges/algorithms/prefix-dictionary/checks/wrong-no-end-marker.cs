using System;
using System.Collections.Generic;

// Without an end-of-word flag, Contains says yes to the start of any word.
public class PrefixDictionary
{
    private readonly HashSet<string> prefixes = new();

    public PrefixDictionary()
    {
    }

    public void Add(string word)
    {
        for (int i = 1; i <= word.Length; i++) prefixes.Add(word[..i]);
    }

    public bool Contains(string word) => prefixes.Contains(word);

    public bool HasPrefix(string prefix) => prefixes.Contains(prefix);
}
