1. Start from `db.Orders`, keep only paid orders, and group them by customer.
2. Project each group into a `CustomerSpend` with `g.Key` and `g.Sum(o => o.TotalPence)`. Grouping only paid orders leaves out customers who have none.
3. Finish with `OrderByDescending`, `ThenBy` on the customer ID, and `Take(3)`, all before anything enumerates the query.
