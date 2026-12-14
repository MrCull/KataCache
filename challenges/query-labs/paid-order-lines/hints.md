1. Start from `db.OrderLines`: each row of the result is one line.
2. Navigation properties do the joins for you: `l.Order.Status` and `l.Product.Name`.
3. Order by `l.OrderId`, then `ThenBy(l => l.Product.Name)`, and project to `LineSummary`.
