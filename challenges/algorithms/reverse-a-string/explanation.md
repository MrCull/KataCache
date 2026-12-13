Build the result by reading text from its last character to its first. In JavaScript and TypeScript, `[...text].reverse().join('')` does the same in one line. In C#, copy the characters into a `char[]`, reverse it and make a new string from it. Each is O(n) time and O(n) space for the new string.

Common slips: a loop that stops at index 1 and drops the first character (caught by `one-character` and `two-characters`), and trimming or changing the case of the text (caught by `leading-and-trailing-spaces` and `keeps-case`).
