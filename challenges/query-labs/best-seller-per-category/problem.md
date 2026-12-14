# Best seller per category

Return an EF Core query for the best-selling product in each category, as `CategoryBestSeller` rows: the `Category`, the product's name as `ProductName`, and its `UnitsSold`.

- A product's `UnitsSold` is the sum of `Quantity` over its lines in orders whose `Status` is `OrderStatus.Paid`. Units, not money.
- In each category, the product with the most units wins. If products tie, the one whose name comes first A to Z wins.
- Leave out categories with no paid sales. Sort the rows by `UnitsSold`, highest first, then by `Category` **Z to A**.

**The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`.

- In the small store, Brush sold 3 + 1 = 4 in paid orders and wins Art. Atlas wins Books with 3. Fable sold 5, but only in a pending order.
- If Zinc and Brush both sold 3 in Art, Brush wins.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. No two products share a name.
