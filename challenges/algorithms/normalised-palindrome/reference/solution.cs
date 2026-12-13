using System;

public bool IsNormalisedPalindrome(string text)
{
    int left = 0, right = text.Length - 1;
    while (left < right)
    {
        if (!char.IsAsciiLetterOrDigit(text[left])) left++;
        else if (!char.IsAsciiLetterOrDigit(text[right])) right--;
        else if (char.ToLowerInvariant(text[left]) != char.ToLowerInvariant(text[right])) return false;
        else { left++; right--; }
    }
    return true;
}
