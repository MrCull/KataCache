using System;
using System.Collections.Generic;

public bool HasDuplicate(int[] numbers)
{
    var seen = new HashSet<int>();
    foreach (int n in numbers)
    {
        if (!seen.Add(n))
            return true;
    }
    return false;
}
