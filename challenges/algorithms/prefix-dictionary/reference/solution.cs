using System;

public class PrefixDictionary
{
    private class Node
    {
        public readonly Node?[] Children = new Node?[26];
        public bool IsWord;
    }

    private readonly Node root = new();

    public PrefixDictionary()
    {
    }

    public void Add(string word)
    {
        var node = root;
        foreach (char letter in word)
            node = node.Children[letter - 'a'] ??= new Node();
        node.IsWord = true;
    }

    public bool Contains(string word) => Find(word)?.IsWord ?? false;

    public bool HasPrefix(string prefix) => Find(prefix) != null;

    // The node at the end of the text's path, or null if no word starts with it.
    private Node? Find(string text)
    {
        Node? node = root;
        foreach (char letter in text)
        {
            node = node.Children[letter - 'a'];
            if (node == null) return null;
        }
        return node;
    }
}
