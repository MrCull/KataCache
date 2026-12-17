# Customers in London

Write one SQL `SELECT` that returns the customers whose `City` is exactly `'London'`, as rows of their `Id` and `Name`, in that order.

- Match the city exactly: `'london'` and `'LONDON'` are other cities.
- Sort by `Name`, A to Z. Customers with the same name come newest first, which means the higher `Id` first.

The **Data** tab shows the store's four tables, how they join, and each example's rows. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

- In the small store, Zoe (1), Cal (3) and Ada (5) live in London, so the result is `(5, Ada)`, `(3, Cal)`, `(1, Zoe)`.
- Three Londoners called Ada with IDs 3, 7 and 9 come out as 9, 7, 3.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text.
