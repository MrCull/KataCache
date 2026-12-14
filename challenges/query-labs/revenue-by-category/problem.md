# Revenue by category

Return an EF Core query for how much each product category has earned, as `CategoryRevenue` rows with the `Category` and its `RevenuePence`.

- A line earns `Quantity × UnitPricePence`, the price the customer paid. A product's `PricePence` is today's price and may have changed since.
- Count only lines of orders whose `Status` is `OrderStatus.Paid`. Leave out categories with no paid lines.
- Sort by `RevenuePence`, highest first. When categories tie, sort them by name **A to Z**.

**The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`, so the grouping and summing happen in the database.

- In the small store, paid Books lines earn 1,200 + 2 × 1,400 + 1,500 = 5,500, so `(Books, 5500)` comes first, then `(Art, 3350)` and `(Garden, 900)`.
- Three categories that each earned 1,000 come out as Art, Books, Garden.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text.
