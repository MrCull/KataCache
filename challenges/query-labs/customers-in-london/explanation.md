`db.Customers.Where(c => c.City == "London").OrderBy(c => c.Name).ThenByDescending(c => c.Id).Select(…)` becomes one `SELECT … WHERE "City" = 'London' ORDER BY "Name", "Id" DESC`.

The tests catch these mistakes:

- Sorting by `Id` instead of `Name` (`small-store`).
- Leaving out the tie-break, or breaking ties by the lower ID. SQLite tends to return rows in ID order, which is the opposite of what's asked (`same-name`).
- Matching the city case-insensitively with `ToLower()` (`exact-city-only`).
- Loading the customers first with `ToList()` or `AsEnumerable()`, which fails the Query contract even when the rows are right.
