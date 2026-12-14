`db.Customers.Where(c => !c.Orders.Any())` becomes `WHERE NOT EXISTS (SELECT 1 FROM "Orders" …)`, an anti-join: keep the rows that have no matching row. `c.Orders.Count() == 0` and `!db.Orders.Any(o => o.CustomerId == c.Id)` work too.

The tests catch these mistakes:

- Counting only paid orders, so a customer with a cancelled order looks new (`cancelled-still-counts`).
- Sorting by `City` alone. SQLite then lists each city's customers in ID order (`sorted-by-city-then-name`).
- Sorting by `Name` alone (`small-store`).
