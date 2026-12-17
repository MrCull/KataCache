# Order totals

Write one SQL `SELECT` that returns **every** order, as rows of the `OrderId`, the customer's name, and the order's total in pence, in that order. The total is the sum of `Quantity × UnitPricePence` over the order's lines.

- Include orders of every status, and orders with no lines, whose total is 0.
- Sort by the total, highest first. Orders with the same total come newest first, which means the higher `OrderId` first.

The trap is the orders with no lines: a plain `JOIN` drops them, and a sum of no rows is `NULL`, not 0. The **Data** tab shows the store's four tables, how they join, and each example's rows. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

- In the small store, cancelled order 2 (one Easel at 4,500) has the highest total, then pending order 4 (5 × 800 = 4,000). Order 6 has no lines and comes last with 0.
- Orders 8 and 5 both total 1,000, so 8 comes before 5.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. Quantities go up to 1,000 and prices up to 5,000,000.
