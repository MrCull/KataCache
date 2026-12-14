using System;
using System.Collections.Generic;

public class LruCache
{
    private readonly int capacity;
    private readonly Dictionary<int, LinkedListNode<(int Key, int Value)>> nodes = new();
    // First is the least recently used entry, Last the most recent.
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
            var oldest = order.First!;
            order.RemoveFirst();
            nodes.Remove(oldest.Value.Key);
        }
        nodes[key] = order.AddLast((key, value));
    }
}
