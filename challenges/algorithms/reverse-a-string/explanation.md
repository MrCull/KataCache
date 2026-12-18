Read `text` backwards, starting at index `n - 1` and including index `0`. In JavaScript, TypeScript and C#, collect the characters in an array in that order, then make one string. This avoids repeatedly copying a growing string.

Java's `StringBuilder.reverse()` and Python's slice with a step of `-1` also reverse the printable ASCII characters in this challenge. Each approach takes O(n) time and O(n) space including the result.

Common slips: a loop that stops at index 1 and drops the first character (caught by `one-character` and `two-characters`), and trimming or changing the case of the text (caught by `leading-and-trailing-spaces` and `keeps-case`).
