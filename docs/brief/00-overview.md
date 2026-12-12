# Product in one minute

Start with [the coding agent brief](OUTCOMES.md). The owner will provide the product name. The technologies and release sizes below are recommendations.

Build a free, browser-based coding practice SPA. The proposed stack starts with Vue 3 and TypeScript. Let anyone open a problem, press Run and get useful feedback without signing in, installing an SDK or sending code to a server. Use Monaco for editing, Roslyn on .NET WebAssembly for C#, and QuickJS for JavaScript and compiled TypeScript. Save work in IndexedDB. Offer offline downloads by language.

**Proposed full launch target of 150 distinct algorithm challenges in all three languages.** Add 12 EF Core query labs using a real relational SQLite provider, subject to the [feasibility test](02-proof-of-concept.md). That makes 162 unique challenges and 462 graded language variants if EF passes. C#, JS and TS are required. EF is the first optional track. A smaller preview must be labelled as such.

**Build one end-to-end slice before writing hundreds of solutions.** Prove type-aware completion, isolation, cancellation and a real SQL query in the published browser build. The biggest ongoing cost is verifying exercises and feedback across languages.

This is a build specification. The accompanying catalogue is an implementation backlog, not a claim that the problems, site or benchmarks already exist.
