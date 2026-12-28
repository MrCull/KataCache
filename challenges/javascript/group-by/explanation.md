Go through the items once. For each, work out the key, create an empty array the first time that key appears, and push the item. That's O(n) calls to `keyOf` and O(n) space, and items keep their order because you visit them in order.

The common slip is testing for a new key with `if (!groups[key])`. An object made with `{}` inherits from `Object.prototype`, so `groups['constructor']` is a function before you've stored anything, and pushing to it throws. `Object.hasOwn(groups, key)` only looks at the object itself. `Object.create(null)` avoids the problem by inheriting nothing, and a `Map` avoids it too, as long as you turn it into an object at the end with `Object.fromEntries`.

`reduce` works as well, but copying the groups on every step (`{ ...groups, [key]: … }`) makes it O(n × groups).
