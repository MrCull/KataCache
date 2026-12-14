# Highest spending customers

Return an EF Core query for the three customers who have paid the most. Each row is a `CustomerSpend` with the customer's `CustomerId` and `TotalPence`, the sum of `TotalPence` over their orders whose `Status` is `OrderStatus.Paid`.

- Ignore `Pending` and `Cancelled` orders.
- Leave out customers with no paid orders. A customer whose paid orders add up to 0 is still included.
- Sort by `TotalPence`, highest first, then by `CustomerId`, lowest first. Return at most three rows.

The model is a small shop, stored in SQLite:

- `Customer`: `Id`, `Name`, and `Orders`.
- `Order`: `Id`, `CustomerId`, `Customer`, `Status` (`Pending`, `Paid` or `Cancelled`, stored as text) and `TotalPence` (a `long`).
- `ShopContext`: `Customers` and `Orders`.

Return the query itself, not a list. The checker runs it once against a fresh database for each test and records the SQL it sends. It must run as exactly one `SELECT`, so the grouping, sorting and limit all happen in the database. Loading orders into memory first (for example with `ToList()`) fails, even if the rows are right. The database is read-only while your query runs.

- Customer 1 paid 500 and 700, customer 2 paid 1,200 and customer 3's 9,000 was cancelled. The result is `(1, 1200)` then `(2, 1200)`: a tie, so the lower ID comes first.
- Customers 2, 3 and 4 each paid 800 and customer 5 paid 3,000. The result is `(5, 3000)`, `(2, 800)`, `(3, 800)`: customer 4 is cut by the tie-break.

Each test has at most 10 customers and 12 orders. IDs are positive. A single order's `TotalPence` is from 0 to 5,000,000,000, so totals can exceed `int`.
