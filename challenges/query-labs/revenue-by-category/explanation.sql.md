Group the paid lines by their product's category and sum what each line earned: `SELECT p.Category, SUM(l.Quantity * l.UnitPricePence) FROM OrderLines AS l JOIN Orders AS o ON o.Id = l.OrderId JOIN Products AS p ON p.Id = l.ProductId WHERE o.Status = 'Paid' GROUP BY p.Category ORDER BY 2 DESC, p.Category`. Filtering in `WHERE`, before grouping, means categories with no paid lines never form a group.

The tests catch these mistakes:

- Using the product's current `PricePence` instead of the price paid (`small-store`, `price-changed-since`).
- Counting pending or cancelled orders (`small-store`, `nothing-paid`).
- Leaving out the A-to-Z tie-break. Sorting only by revenue lets SQLite put tied categories in any order (`three-way-tie`).
