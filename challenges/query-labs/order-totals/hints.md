1. Start from `db.Orders`, so that orders with no lines are still there.
2. Inside one `Select`, use `o.Customer.Name` and `o.Lines.Sum(l => l.Quantity * l.UnitPricePence)`. EF Core turns both into SQL, not extra queries.
3. Sort by the total, then `ThenByDescending` on the order ID.
