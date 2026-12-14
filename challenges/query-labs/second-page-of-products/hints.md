1. A page only means something once the order is fixed, so sort before anything else, and give tied prices a second key.
2. `Skip` the first page, then `Take` the next one. The order of those two calls matters.
3. Project to `ProductRow` with `Select`. EF Core turns `Skip` and `Take` into `LIMIT … OFFSET …`.
