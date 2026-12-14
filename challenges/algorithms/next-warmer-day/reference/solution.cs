using System;
using System.Collections.Generic;

public int[] DaysUntilWarmer(int[] temperatures)
{
    var waits = new int[temperatures.Length];
    var waiting = new Stack<int>();
    for (int day = 0; day < temperatures.Length; day++)
    {
        while (waiting.Count > 0 && temperatures[waiting.Peek()] < temperatures[day])
        {
            int earlier = waiting.Pop();
            waits[earlier] = day - earlier;
        }
        waiting.Push(day);
    }
    return waits;
}
