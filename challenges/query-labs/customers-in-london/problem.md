# Customers in London

Return an EF Core query for the customers whose `City` is exactly `"London"`, as `CustomerSummary` rows with their `Id` and `Name`.

- Match the city exactly: `"london"` and `"LONDON"` are other cities.
- Sort by `Name`, A to Z. Customers with the same name come newest first, which means the higher `Id` first.

**The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`.

- In the small store, Zoe (1), Cal (3) and Ada (5) live in London, so the result is `(5, Ada)`, `(3, Cal)`, `(1, Zoe)`.
- Three Londoners called Ada with IDs 3, 7 and 9 come out as 9, 7, 3.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text.
