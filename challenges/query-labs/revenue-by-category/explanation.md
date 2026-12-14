Group the paid lines by their product's category and sum what each line earned: `db.OrderLines.Where(l => l.Order.Status == OrderStatus.Paid).GroupBy(l => l.Product.Category).Select(g => new CategoryRevenue { Category = g.Key, RevenuePence = g.Sum(l => l.Quantity * l.UnitPricePence) })`, then sort. EF Core sends one `SELECT … JOIN … GROUP BY … ORDER BY`. `Quantity` is an `int` and `UnitPricePence` a `long`, so the product is a `long`.

The tests catch these mistakes:

- Using the product's current `PricePence` instead of the price paid (`small-store`, `price-changed-since`).
- Counting pending or cancelled orders (`small-store`, `nothing-paid`).
- Leaving out the A-to-Z tie-break. Sorting only by revenue lets SQLite put tied categories in any order, and here it lists them Z to A (`three-way-tie`).
