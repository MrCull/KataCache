using System;

public class WildcardDictionary
{
    private class Node
    {
        public readonly Node?[] Children = new Node?[26];
        public bool IsWord;
    }

    private readonly Node root = new();

    public WildcardDictionary()
    {
    }

    public void Add(string word)
    {
        var node = root;
        foreach (char letter in word)
            node = node.Children[letter - 'a'] ??= new Node();
        node.IsWord = true;
    }

    public bool Matches(string pattern) => Search(root, pattern, 0);

    private static bool Search(Node node, string pattern, int i)
    {
        if (i == pattern.Length) return node.IsWord;
        if (pattern[i] != '.')
        {
            var child = node.Children[pattern[i] - 'a'];
            return child != null && Search(child, pattern, i + 1);
        }
        foreach (var child in node.Children)
            if (child != null && Search(child, pattern, i + 1)) return true;
        return false;
    }
}
