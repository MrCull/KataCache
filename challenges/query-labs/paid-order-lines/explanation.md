Following navigation properties is the shortest route: `db.OrderLines.Where(l => l.Order.Status == OrderStatus.Paid).OrderBy(l => l.OrderId).ThenBy(l => l.Product.Name).Select(…)`. EF Core writes the two `INNER JOIN`s for you. An explicit `join` in query syntax produces the same SQL.

The tests catch these mistakes:

- Keeping lines of pending or cancelled orders (`small-store`, `nothing-paid`).
- Sorting by `OrderId` alone. SQLite then returns each order's lines in line ID order, which isn't name order (`names-out-of-order`).
- Loading lines and looking products up in memory, which fails the Query contract.
