`SELECT c.Id, c.Name FROM Customers AS c WHERE NOT EXISTS (SELECT 1 FROM Orders AS o WHERE o.CustomerId = c.Id) ORDER BY c.City, c.Name` is an anti-join: keep the rows that have no matching row. `LEFT JOIN Orders … WHERE o.Id IS NULL` and `WHERE c.Id NOT IN (SELECT CustomerId FROM Orders)` work too. Take care with `NOT IN` in general: if the subquery returns even one `NULL`, the filter keeps no rows.

The tests catch these mistakes:

- Counting only paid orders, so a customer with a cancelled order looks new (`cancelled-still-counts`).
- An inner `JOIN` with `WHERE o.Id IS NULL`, which can never match (`small-store`).
- Sorting by `City` alone. SQLite then lists each city's customers in ID order (`sorted-by-city-then-name`).
- Sorting by `Name` alone (`small-store`).
