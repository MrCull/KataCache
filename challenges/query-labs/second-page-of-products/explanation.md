Order, then page: `db.Products.OrderByDescending(p => p.PricePence).ThenBy(p => p.Name).Skip(3).Take(3).Select(…)`. EF Core sends one `SELECT … ORDER BY "PricePence" DESC, "Name" LIMIT 3 OFFSET 3`, so only the page's rows come back.

Paging only works with a complete order. Without the name tie-break, products with the same price can land on either page, and SQLite then happens to use ID order.

The tests catch these mistakes:

- Returning the first page (`small-store`).
- `Take(3).Skip(3)`, which skips everything it just took (`price-ties`).
- Leaving out the tie-break (`price-ties`, `all-same-price`).
- Sorting cheapest first.
