# Longest common subsequence

A subsequence of a string is what's left after deleting any number of its characters, possibly none, without reordering the rest. `"bit"` is a subsequence of `"orbit"`, but `"tib"` is not. Given two strings `first` and `second`, return the length of the longest string that is a subsequence of both. If they share no characters, return `0`.

- `"gardening"` and `"dancing"` return `5`. `"aning"` is a subsequence of both, and no longer one exists.
- `"orbit"` and `"robin"` return `3`, for example `"rbi"`.

The characters of a subsequence don't have to be next to each other in either string. Each string holds 0 to 1,000 lowercase ASCII letters (`a` to `z`). Aim for O(n·m) time, where `n` and `m` are the two lengths.
