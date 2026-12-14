# Order totals without N+1

Return an EF Core query for **every** order, as `OrderTotal` rows: the `OrderId`, the customer's name as `CustomerName`, and the order's `TotalPence`, the sum of `Quantity × UnitPricePence` over its lines.

- Include orders of every status, and orders with no lines, whose total is 0.
- Sort by `TotalPence`, highest first. Orders with the same total come newest first, which means the higher `OrderId` first.

The trap here is the "N+1" pattern: one query for the orders, then one more per order for its lines or customer. On a real database each of those is a round trip. The checker allows exactly **one** SQL command. **The data** below shows the store's four tables, how they join, and each example's rows.

- In the small store, cancelled order 2 (one Easel at 4,500) has the highest total, then pending order 4 (5 × 800 = 4,000). Order 6 has no lines and comes last with 0.
- Orders 8 and 5 both total 1,000, so 8 comes before 5.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. Quantities go up to 1,000 and prices up to 5,000,000, so totals can exceed `int`.
