1. The new function has to remember something between calls. A variable declared inside `once`, but outside the function it returns, lives as long as that function does.
2. Remember two things: whether `fn` has run yet, and what it returned.
3. Use a separate true or false variable for "has it run?". Checking whether the result is `undefined` goes wrong when `undefined` is the real result.
