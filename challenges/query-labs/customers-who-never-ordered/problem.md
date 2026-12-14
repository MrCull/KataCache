# Customers who never ordered

Return an EF Core query for the customers who have never placed an order, as `CustomerSummary` rows with their `Id` and `Name`.

- Any order counts, whatever its `Status`: a customer with only a cancelled order has still ordered.
- Sort by `City`, A to Z, then by `Name`, A to Z. No two customers in the same city share a name.

**The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`.

- In the small store, Ada (London) and Ivy (Bath) have no orders, so the result is `(6, Ivy)` then `(5, Ada)`: Bath sorts before London.
- A customer whose only order was cancelled is not in the result.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. No two customers in the same city share a name.
