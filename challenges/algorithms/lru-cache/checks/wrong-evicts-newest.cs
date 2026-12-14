using System;
using System.Collections.Generic;

// Evicts the most recently used key instead of the least recently used one.
public class LruCache
{
    private readonly int capacity;
    private readonly Dictionary<int, LinkedListNode<(int Key, int Value)>> nodes = new();
    private readonly LinkedList<(int Key, int Value)> order = new();

    public LruCache(int capacity)
    {
        this.capacity = capacity;
    }

    public int Get(int key)
    {
        if (!nodes.TryGetValue(key, out var node)) return -1;
        order.Remove(node);
        order.AddLast(node);
        return node.Value.Value;
    }

    public void Put(int key, int value)
    {
        if (nodes.TryGetValue(key, out var node))
        {
            node.Value = (key, value);
            order.Remove(node);
            order.AddLast(node);
            return;
        }
        if (nodes.Count == capacity)
        {
            var newest = order.Last!;
            order.RemoveLast();
            nodes.Remove(newest.Value.Key);
        }
        nodes[key] = order.AddLast((key, value));
    }
}
