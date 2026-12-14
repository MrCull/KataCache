using System;

public int FewestCoins(int[] coins, int amount)
{
    const int Impossible = int.MaxValue;
    var fewest = new int[amount + 1];
    Array.Fill(fewest, Impossible);
    fewest[0] = 0;
    for (int a = 1; a <= amount; a++)
    {
        foreach (int c in coins)
        {
            if (c <= a && fewest[a - c] != Impossible)
                fewest[a] = Math.Min(fewest[a], fewest[a - c] + 1);
        }
    }
    return fewest[amount] == Impossible ? -1 : fewest[amount];
}
