using System;

public int BestProfit(int[] prices)
{
    int lowest = int.MaxValue, best = 0;
    foreach (int price in prices)
    {
        if (price > lowest) best = Math.Max(best, price - lowest);
        lowest = Math.Min(lowest, price);
    }
    return best;
}
