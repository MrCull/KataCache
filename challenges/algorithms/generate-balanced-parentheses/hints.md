1. Build the string one bracket at a time. At any point, which of the two brackets are allowed next?
2. You can add `(` while you've used fewer than `pairs` of them. You can add `)` only while it would close something: fewer `)` than `(` so far.
3. Try `(` before `)` at each step and the strings come out already sorted.
