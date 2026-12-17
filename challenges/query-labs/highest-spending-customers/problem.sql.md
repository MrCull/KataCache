# Highest spending customers

Write one SQL `SELECT` that returns the three customers who have paid the most, as rows of their `CustomerId` and their total in pence, in that order. A customer's total is the sum of `TotalPence` over their orders whose `Status` is `'Paid'`.

- Ignore `'Pending'` and `'Cancelled'` orders.
- Leave out customers with no paid orders. A customer whose paid orders add up to 0 is still included.
- Sort by the total, highest first, then by `CustomerId`, lowest first. Return at most three rows.

The model is a small shop with `Customers` and their `Orders`. The **Data** tab shows its tables, how they join, and each example's rows. `Status` is stored as text. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

- Customer 1 paid 500 and 700, customer 2 paid 1,200 and customer 3's 9,000 was cancelled. The result is `(1, 1200)` then `(2, 1200)`: a tie, so the lower ID comes first.
- Customers 2, 3 and 4 each paid 800 and customer 5 paid 3,000. The result is `(5, 3000)`, `(2, 800)`, `(3, 800)`: customer 4 is cut by the tie-break.

Each test has at most 10 customers and 12 orders. IDs are positive. A single order's `TotalPence` is from 0 to 5,000,000,000.
