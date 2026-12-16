# Customer spending report

The shop wants a report on **every** customer: one `CustomerReportRow` each, with their `CustomerId` and `Name`, how many paid orders they've placed (`PaidOrders`), what they've spent in total (`SpentPence`) and their biggest single order (`LargestOrderPence`). Return it as an EF Core query.

- Count only orders whose `Status` is `OrderStatus.Paid`. Pending and cancelled orders don't count at all.
- A line costs `Quantity × UnitPricePence`, the price the customer paid. A product's `PricePence` is today's price and may have changed since.
- An order's total is the sum of its lines. `SpentPence` is the sum of the customer's paid order totals, and `LargestOrderPence` is the biggest of them.
- `PaidOrders` counts orders, not lines: a paid order with three lines counts once, and a paid order with no lines counts too, with a total of 0.
- A customer with no paid orders, including one who has never ordered, is still in the report, with `0`, `0` and `0`.
- Sort by `SpentPence`, highest first. Customers who spent the same come in `Name` order, A to Z. No two customers share a name.

This is the report you'd write at work, and the first two examples are the sample data you'd try it on. A query can pass both and still be wrong: the other tests include customers who tie, customers who have never paid, and orders with several lines. **The data** below shows the store's four tables, how they join, and each example's rows. Return the query itself, not a list. It must run as one `SELECT`.

- In the small store, Zoe paid for two orders, 1,500 and 1,200, so her row is `(1, Zoe, 2, 2700, 1500)`. Bea's one Easel at 4,500 puts her first.
- If Ada and Zoe both spent 2,000, Ada comes first. A customer who never ordered comes last with the other zeros, in name order.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text. Quantities go up to 1,000 and prices up to 5,000,000, so totals can exceed `int`.
