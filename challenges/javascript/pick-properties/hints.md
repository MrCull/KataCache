1. You're making one object type from another. TypeScript can loop over a union of names to build an object type. This is called a mapped type.
2. A mapped type looks like an index signature with `in`: `{ [P in Names]: … }`. Which names do you want to loop over?
3. `T[P]` is the type of property `P` in `T`. Use it for each property's type.
