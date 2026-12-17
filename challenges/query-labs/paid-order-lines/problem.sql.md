# Paid order lines

Write one SQL `SELECT` that returns every order line that belongs to a **paid** order, as rows of the line's `OrderId`, its product's name, and its `Quantity`, in that order.

- Only lines whose order has `Status` `'Paid'`. Pending and cancelled orders don't count.
- Sort by `OrderId`, lowest first, then by the product's name, A to Z.

The product's name lives in `Products`, and the status in `Orders`: you'll need both joins. The **Data** tab shows the store's four tables, how they join, and each example's rows. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

- In the small store, order 1 is paid, with Dune × 1 and Atlas × 2, so it starts `(1, Atlas, 2)`, `(1, Dune, 1)`. Orders 2 and 4 aren't paid and don't appear.
- A paid order with no lines adds no rows.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. No two products share a name, and an order has at most one line for each product.
