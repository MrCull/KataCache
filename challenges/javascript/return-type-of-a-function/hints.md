1. You need to ask a question about `F`: "does it look like a function, and if so, what does it return?" A conditional type asks questions: `F extends … ? … : …`.
2. Inside the pattern after `extends`, `infer R` tells TypeScript to work out the type in that place and call it `R`.
3. Match any function with `(...args: any[]) => infer R`, and give back `R`. The other branch can't happen, so use `never`.
