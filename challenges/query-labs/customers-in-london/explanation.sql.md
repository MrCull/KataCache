`SELECT Id, Name FROM Customers WHERE City = 'London' ORDER BY Name, Id DESC` filters, then sorts by name with the higher ID first among equal names.

The tests catch these mistakes:

- Sorting by `Id` instead of `Name` (`small-store`).
- Leaving out the tie-break, or breaking ties by the lower ID. SQLite tends to return rows in ID order, which is the opposite of what's asked (`same-name`).
- Matching the city case-insensitively with `LIKE` or `lower(City)` (`exact-city-only`).
- Returning `Name` before `Id`: columns are matched by position (`small-store`).
