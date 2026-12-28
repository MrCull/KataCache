1. Start with one level. A mapped type over `keyof T`, with `?` after the brackets, makes each property optional.
2. Now each property's type needs the same treatment. A type can refer to itself: what if a property's type were `DeepPartial<T[K]>`?
3. Decide first what `T` is, using conditional types. If it's a function or an array, give back `T`. If it's any other `object`, map over it. Otherwise it's a simple type, so give back `T`.
