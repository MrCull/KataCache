Order, then page: `SELECT Id, Name, PricePence FROM Products ORDER BY PricePence DESC, Name LIMIT 3 OFFSET 3`. SQLite also accepts `LIMIT 3, 3`, where the offset comes first.

Paging only works with a complete order. Without the name tie-break, products with the same price can land on either page, and SQLite then happens to use ID order.

The tests catch these mistakes:

- Returning the first page (`small-store`).
- Sorting cheapest first (`small-store`).
- Leaving out the tie-break (`price-ties`, `all-same-price`).
