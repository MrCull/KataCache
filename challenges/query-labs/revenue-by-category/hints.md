1. Start from `db.OrderLines` and keep the ones whose `Order.Status` is paid.
2. `GroupBy(l => l.Product.Category)`, then `Select` each group into a `CategoryRevenue` with `g.Sum(l => l.Quantity * l.UnitPricePence)`.
3. Sort with `OrderByDescending` on the revenue, then `ThenBy` on the category.
