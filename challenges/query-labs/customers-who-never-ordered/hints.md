1. Each customer has an `Orders` navigation property. What does `Any()` say about it?
2. Keep the customers whose `Orders` has nothing in it. EF Core turns that test into `NOT EXISTS`, so no orders are loaded.
3. Sort with `OrderBy(c => c.City).ThenBy(c => c.Name)` and project.
