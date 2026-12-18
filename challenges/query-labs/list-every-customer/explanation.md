`SELECT Id, Name FROM Customers ORDER BY Id` picks the two columns from the customers table and sorts the rows by ID. SQLite may already return these rows in ID order even if you omit `ORDER BY`. Only an explicit sort guarantees that order.

The tests catch these mistakes:

- Reading from `Products`, which also has an `Id` and a `Name` (`small-store`).
- Sorting by `Name` instead of `Id` (`small-store`).
- Returning `Name` before `Id`: columns are matched by position (`small-store`).
