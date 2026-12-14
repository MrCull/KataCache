# Paid order lines

Return an EF Core query for every order line that belongs to a **paid** order, as `LineSummary` rows: the line's `OrderId`, its product's name as `ProductName`, and its `Quantity`.

- Only lines whose order has `Status` `OrderStatus.Paid`. Pending and cancelled orders don't count.
- Sort by `OrderId`, lowest first, then by `ProductName`, A to Z.

The product's name lives in `Products`, and the status in `Orders`: you'll need both joins. **The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`.

- In the small store, order 1 is paid, with Dune × 1 and Atlas × 2, so it starts `(1, Atlas, 2)`, `(1, Dune, 1)`. Orders 2 and 4 aren't paid and don't appear.
- A paid order with no lines adds no rows.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. No two products share a name, and an order has at most one line for each product.
