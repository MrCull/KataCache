1. A template literal type can take text apart: in ``Path extends `${infer First}/${infer Rest}` ``, `First` is everything before the first `/`, and `Rest` is everything after it.
2. Deal with one part at a time. If the path splits at a `/`, the answer is the names in `First` together with the names in `Rest`. A type can call itself for each.
3. When there's no `/` left, you have a single part. If it matches `:${infer Name}`, the answer is `Name`. If not, it's `never`, which disappears when you add it to a union.
