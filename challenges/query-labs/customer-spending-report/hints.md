1. Every customer needs a row, so start from `db.Customers`. Starting from orders or order lines loses the customers who have none.
2. Work out each column inside one `Select` over `c.Orders.Where(o => o.Status == OrderStatus.Paid)`: `Count()` for the orders, and `SelectMany(o => o.Lines)` then `Sum(...)` for the spend. EF Core turns each into a subquery, and the sum of nothing is 0.
3. `Max` is different: in SQL, the biggest of no rows is `NULL`, and a `long` can't hold `NULL`. Take the maximum of `(long?)` order totals, then use `?? 0`.
4. Sort with `OrderByDescending` on the spend, then `ThenBy` on the name.
