# Read names from a route

Web frameworks know that a handler for `/users/:userId/posts/:postId` gets a `userId` and a `postId`. They read the names from the text of the path, using types. Write the type `RouteParams<Path>` that does it.

A path is made of parts separated by `/`. A part that starts with `:` is a parameter, and its name is the rest of that part. The result is a union of all the names.

For example, `RouteParams<'/users/:userId/posts/:postId'>` is `'userId' | 'postId'`.

- A path with no parameters gives `never`.
- A `:` anywhere other than the start of a part is ordinary text, as in `/time/12:30`.
- Anything that isn't a string must be a compile error. The starter's `extends string` already takes care of that.

Paths have up to 10 parts, and a parameter's name is never empty.

Each test uses `RouteParams` on some types and checks that the result is exactly the type shown. The last one checks that a use which makes no sense is a compile error. Nothing runs: TypeScript's own checker does the marking.
