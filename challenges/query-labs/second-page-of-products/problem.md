# Second page of products

A shop lists its products three to a page, most expensive first. Return an EF Core query for the **second** page, as `ProductRow` rows with the product's `Id`, `Name` and `PricePence`.

- Sort by `PricePence`, highest first. Products with the same price are sorted by `Name`, A to Z.
- A page holds three products, so page two is the fourth, fifth and sixth. It can hold fewer than three, or none.

**The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`, so the paging happens in the database.

- In the small store the order is Easel 4,500, Atlas 1,500, Dune 1,200, then Canvas and Gloves at 900, Fable 800 and Brush 400. Page two is `Canvas`, `Gloves`, `Fable`.
- With only three products, page two is empty.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. No two products share a name.
