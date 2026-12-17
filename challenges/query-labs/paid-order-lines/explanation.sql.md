Join each line to its order and its product, keep the paid ones, and sort: `SELECT l.OrderId, p.Name, l.Quantity FROM OrderLines AS l JOIN Orders AS o ON o.Id = l.OrderId JOIN Products AS p ON p.Id = l.ProductId WHERE o.Status = 'Paid' ORDER BY l.OrderId, p.Name`. A subquery such as `WHERE l.OrderId IN (SELECT Id FROM Orders WHERE Status = 'Paid')` works for the status too.

The tests catch these mistakes:

- Keeping lines of pending or cancelled orders (`small-store`, `nothing-paid`).
- Writing the status as `'paid'`, which matches nothing (`small-store`).
- Sorting by `OrderId` alone. SQLite then returns each order's lines in line ID order, which isn't name order (`names-out-of-order`).
