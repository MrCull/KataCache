Start from `db.Customers` and build every column in one projection over each customer's paid orders:

- `PaidOrders = paid.Count()`
- `SpentPence = paid.SelectMany(o => o.Lines).Sum(l => l.Quantity * l.UnitPricePence)`
- `LargestOrderPence = paid.Select(o => (long?)o.Lines.Sum(l => l.Quantity * l.UnitPricePence)).Max() ?? 0`

Then `OrderByDescending(r => r.SpentPence).ThenBy(r => r.Name)`. EF Core turns each column into a correlated subquery, so it's still one `SELECT`, and every customer gets a row whether or not they've ordered.

Two things make this harder than it looks. First, EF Core wraps `Sum` in `COALESCE(..., 0)`, so the sum of no rows is 0, but `Max` of no rows is `NULL` in SQL. Mapping `NULL` into a `long` fails, so the plain `Max(...)` version works on the sample data and then errors on the first customer who hasn't paid. Casting to `long?` lets the `NULL` through, and `?? 0` turns it into 0 inside the SQL. Second, the sample data has no ties and everyone has paid, so a query that drops customers or forgets the tie-break looks right until it meets real data. That's why the tests are named for the traps.

The tests catch these mistakes:

- Grouping `OrderLines` by customer, which drops customers with no paid orders and paid orders with no lines (`customer-with-no-orders`, `paid-order-without-lines`).
- Keeping only customers with a paid order (`only-unpaid-orders`, `nobody-has-paid`).
- `Max` without `long?`, which fails for a customer with no paid orders (`customer-with-no-orders`).
- Counting lines instead of orders, or taking the biggest line instead of the biggest order (`repeat-customers`).
- Counting pending or cancelled orders (`only-unpaid-orders`).
- Using today's `PricePence` (`prices-changed`).
- Leaving out the name tie-break. Sorting only by spend lets SQLite keep tied customers in ID order, which isn't name order here (`two-customers-tie`).
