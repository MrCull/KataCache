1. Start from `Orders`, join `Customers` for the name, and bring in the lines so that an order with none still has a row.
2. A `LEFT JOIN` keeps the order and fills the line's columns with `NULL`. Group by the order and sum.
3. `SUM` of only `NULL`s is `NULL`. `COALESCE(…, 0)` turns it into 0.
