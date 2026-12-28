1. Deal with the easy answers first: if `a === b` they're equal. If they're not, and either one isn't an object, they're different.
2. For two arrays or two objects, compare how many entries they have, then compare each entry with the same function.
3. Watch three traps. `typeof null` is `'object'`. `typeof []` is too, so check `Array.isArray` on both. And before comparing `b[key]`, make sure `b` really has that key.
