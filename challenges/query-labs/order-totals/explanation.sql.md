Start with `Orders` and join each order to its customer for the name. A `LEFT JOIN` to `OrderLines` preserves orders with no lines. Group by the order ID and customer name so that two orders from the same customer stay separate.

Use `COALESCE(SUM(l.Quantity * l.UnitPricePence), 0) AS TotalPence` to turn the missing lines' `NULL` sum into zero. Sort by `TotalPence DESC, o.Id DESC` so that order 8 comes before order 5 when both total 1,000.

The tests catch these mistakes:

- An inner `JOIN` to the lines, which drops orders with no lines (`small-store`, `orders-without-lines`).
- Leaving out `COALESCE`, so an order with no lines totals `NULL` (`small-store`).
- Leaving out the tie-break, or breaking ties by the lower ID (`equal-totals`).
