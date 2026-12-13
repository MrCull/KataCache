using System;
using System.Collections.Generic;

public bool IsBalanced(string text)
{
    var stack = new Stack<char>();
    foreach (char c in text)
    {
        char expected = c switch { ')' => '(', ']' => '[', '}' => '{', _ => '\0' };
        if (expected == '\0') stack.Push(c);
        else if (stack.Count == 0 || stack.Pop() != expected) return false;
    }
    return stack.Count == 0;
}
