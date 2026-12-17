1. Where does the colleague's code talk to the database? Count how many times that line runs.
2. The count can be part of the same query: each customer has an `Orders` navigation property, and `Count()` on it inside a `Select` becomes a subquery in the one `SELECT`.
3. Sort with `OrderBy(c => c.Name).ThenBy(c => c.Id)`, project with `c.Orders.Count()`, and finish with `ToList()`.
