# Customer spending report

The shop wants a report on **every** customer: one row each, with their `Id` and `Name`, how many paid orders they've placed, what they've spent in total, and their biggest single order, in that order. Write it as one SQL `SELECT`.

- Count only orders whose `Status` is `'Paid'`. Pending and cancelled orders don't count at all.
- A line costs `Quantity × UnitPricePence`, the price the customer paid. A product's `PricePence` is today's price and may have changed since.
- An order's total is the sum of its lines. The spend is the sum of the customer's paid order totals, and the biggest order is the largest of them.
- The count is of orders, not lines: a paid order with three lines counts once, and a paid order with no lines counts too, with a total of 0.
- A customer with no paid orders, including one who has never ordered, is still in the report, with `0`, `0` and `0`.
- Sort by the spend, highest first. Customers who spent the same come in `Name` order, A to Z. No two customers share a name.

This is the report you'd write at work, and the first two examples are the sample data you'd try it on. A query can pass both and still be wrong: the other tests include customers who tie, customers who have never paid, and orders with several lines. The **Data** tab shows the store's four tables, how they join, and each example's rows. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

- In the small store, Zoe paid for two orders, 1,500 and 1,200, so her row is `(1, Zoe, 2, 2700, 1500)`. Bea's one Easel at 4,500 puts her first.
- If Ada and Zoe both spent 2,000, Ada comes first. A customer who never ordered comes last with the other zeros, in name order.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. Quantities go up to 1,000 and prices up to 5,000,000.
