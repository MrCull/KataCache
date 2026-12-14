Project everything in one `Select` over `db.Orders`: `new OrderTotal { OrderId = o.Id, CustomerName = o.Customer.Name, TotalPence = o.Lines.Sum(l => l.Quantity * l.UnitPricePence) }`. EF Core joins the customer and turns the sum into a correlated subquery, so one `SELECT` brings back every row. The sum of no lines is 0.

The N+1 version enumerates the orders, then asks the database for each order's lines and customer. It gives the same rows but sends 1 + 2N commands; the Query contract shows how many.

The tests catch these mistakes:

- N+1 queries, or loading orders into memory first.
- Grouping `OrderLines` by order, which drops orders with no lines (`small-store`, `orders-without-lines`).
- Leaving out the tie-break, or breaking ties by the lower ID (`equal-totals`).
