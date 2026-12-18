# List every customer

The tutorial challenge, to learn how the site works. Write one SQL `SELECT` that returns every row of the `Customers` table, as its `Id` and `Name`, in that order, sorted by `Id` from lowest to highest.

- In the small store, the customers are Zoe (1), Ada (2) and Cal (3), so the result is `(1, Zoe)`, `(2, Ada)`, `(3, Cal)`.
- With no customers, the result is no rows.

The **Data** tab shows the store's four tables, how they join, and each example's rows. You only need `Customers` here. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

Each test has at most 12 customers and 6 products. IDs are positive and unique.

How to try it: write the query in the editor, then press Run tests. Every run checks the two examples above and some more tests you can't see, and gives your query a score. Fix whatever fails, then run again.
