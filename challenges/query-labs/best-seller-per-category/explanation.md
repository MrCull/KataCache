Start with the lines from paid orders and group them by product. Sum each group's quantities to get its units sold. Products without paid lines never form a group, so categories without sales drop out too.

A product wins if no other product in its category beats it. Use `!sales.Any(...)` to rule out a rival with more units or an equal total and an earlier name. For example, Brush and Zinc both sold three units, so Brush rules out Zinc. Only after choosing the winners do we sort by units and then by category, both descending.

EF Core translates the comparison into a `NOT EXISTS` subquery. Both uses of `sales` become part of the same SQL statement. Grouping the lines first lets the database compare totals without writing a separate sum for every comparison.

The tests catch these mistakes:

- Ranking by revenue instead of units (`units-not-revenue`).
- Counting pending or cancelled orders (`small-store`, `nothing-paid`).
- Leaving out the product name tie-break (`ties-in-each-category`).
- Leaving out the Z-to-A category tie-break. Sorting only by units lets SQLite put tied rows in any order, and here it lists them A to Z (`ties-in-each-category`).
