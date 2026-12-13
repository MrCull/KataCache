using System;

public int BiggestValue(int[] numbers)
{
    int biggest = numbers[0];
    foreach (int n in numbers)
        if (n > biggest)
            biggest = n;
    return biggest;
}
