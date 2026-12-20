# 20 December 2026: say "LeetCode-style" where people search for it

The owner wants searches like "leetcode" and "coding challenges" to find the site. Search Console, two days after the sitemap went in, showed one query, "find largest number in array in c#", with no clicks.

- **The home page's title, description and static heading say "free LeetCode-style coding challenges and interview practice"** (`apps/web/src/seo.ts`). "LeetCode" is how most programmers name this kind of practice, and the challenges are the classic problems it made famous. The description now lists every language from `LANGUAGE_ORDER`, so it no longer goes stale (it still said JavaScript, TypeScript and C# after Python, SQL and Java arrived).
- **"LeetCode-style", never "LeetCode"**: the site describes itself by comparison and doesn't present itself as LeetCode or use its logo. Challenge titles keep our own names, with the well-known name as the first alias ("Pair sum (two sum) in C#").
- **The words are on the page learners see**, not only in tags: the catalogue banner says "Free LeetCode-style challenges" to returning learners. First-time visitors still get the "Which language?" question.
- **Challenges without aliases got them** where people search a different phrase: Biggest value ("largest number in array", the query Search Console showed) and Reverse a string.

What this can't do: a site a few days old with no links won't rank for "leetcode" (LeetCode owns it) or for "coding challenges" (HackerRank, Codewars, Exercism and LeetCode hold it, with years of links). The realistic wins are long searches: "two sum c#", "leetcode-style problems in c#", "free leetcode alternative". Links from places programmers read, and time, move rankings far more than any title.
