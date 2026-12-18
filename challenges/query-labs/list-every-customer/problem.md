# List every customer

The tutorial challenge, to learn how the site works. Write one SQL `SELECT` that returns every row of the `Customers` table, as its `Id` and `Name`, in that order, sorted by `Id` from lowest to highest.

- In the small store, the customers are Zoe (1), Ada (2) and Cal (3), so the result is `(1, Zoe)`, `(2, Ada)`, `(3, Cal)`.
- In the second example, the IDs arrive in the order 3, 1, 2. Return `(1, Moss)`, `(2, Kit)`, `(3, Bea)`.
- With no customers, return no rows.

The **Data** tab shows the store's four tables, how they join, and each example's rows. You only need `Customers` here. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

Each test has at most 12 customers and 6 products. IDs are positive and unique.

How to try it: write the query in the editor, then press Run tests. Each run checks both examples and some extra cases. Look under **More tests** in the results to see those cases and how your query did. Fix whatever fails, then run again.
