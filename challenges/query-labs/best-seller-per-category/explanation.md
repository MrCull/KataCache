Work out each product's paid units in a projection and keep the products that sold. Then keep a product only when no product in its category beats it: `sales.Where(x => !sales.Any(y => y.Category == x.Category && (y.Units > x.Units || (y.Units == x.Units && y.Name.CompareTo(x.Name) < 0))))`. EF Core inlines `sales` both times, so it's still one `SELECT`, with a `NOT EXISTS` subquery.

The obvious LINQ, `GroupBy(x => x.Category).Select(g => g.OrderByDescending(x => x.Units).First())`, reads well but EF Core 11 can't translate "first of each group" when the sort key is itself a computed total: it throws, and the error says so. The `NOT EXISTS` form is the classic SQL answer to "greatest row per group".

The tests catch these mistakes:

- Ranking by revenue instead of units (`units-not-revenue`).
- Counting pending or cancelled orders (`small-store`, `nothing-paid`).
- Leaving out the product name tie-break (`ties-in-each-category`).
- Leaving out the Z-to-A category tie-break. Sorting only by units lets SQLite put tied rows in any order, and here it lists them A to Z (`ties-in-each-category`).
