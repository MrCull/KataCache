# Best seller per category

Write one SQL `SELECT` that returns the best-selling product in each category, as rows of the `Category`, the product's name, and its units sold, in that order.

- A product's units sold is the sum of `Quantity` over its lines in orders whose `Status` is `'Paid'`. Units, not money.
- In each category, the product with the most units wins. If products tie, the one whose name comes first A to Z wins.
- Leave out categories with no paid sales. Sort the rows by units sold, highest first, then by `Category` **Z to A**.

The **Data** tab shows the store's four tables, how they join, and each example's rows. The database is SQLite and read-only. Columns are matched by position, so their names don't matter.

- In the small store, Brush sold 3 + 1 = 4 in paid orders and wins Art. Atlas wins Books with 3. Fable sold 5, but only in a pending order.
- If Zinc and Brush both sold 3 in Art, Brush wins.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. No two products share a name.
