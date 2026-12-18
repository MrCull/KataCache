Join each line to its order for the status and its product for the category. Filter to paid orders before grouping by category. That way categories with no paid lines never form a group.

For each group, `SUM(l.Quantity * l.UnitPricePence) AS RevenuePence` adds up what customers paid, even if the product price has changed since. Sort by `RevenuePence DESC, p.Category` so that categories with equal revenue appear alphabetically.

The tests catch these mistakes:

- Using the product's current `PricePence` instead of the price paid (`small-store`, `price-changed-since`).
- Counting pending or cancelled orders (`small-store`, `nothing-paid`).
- Leaving out the A-to-Z tie-break. Sorting only by revenue lets SQLite put tied categories in any order (`three-way-tie`).
