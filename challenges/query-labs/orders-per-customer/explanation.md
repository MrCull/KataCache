`db.Customers.Select(c => new CustomerOrderCount { …, Orders = c.Orders.Count() })` becomes one `SELECT` with a correlated subquery, `(SELECT COUNT(*) FROM "Orders" … WHERE "c"."Id" = "o"."CustomerId")`, so the database does the counting and EF Core sends one command whatever the number of customers. `ToList()` at the end runs it.

N+1 happens whenever a query runs inside a loop over the results of another query. Here the first `ToList()` ends the query, so the `Select` after it is a loop in C#, with an explicit `db.Orders.Count(...)` per customer. With lazy loading turned on, it hides inside a plain `c.Orders.Count` too. The fix is the same either way: ask for everything in one query, with a projection or with `Include(c => c.Orders)`. `Include` also passes, as one query with a join, but it loads every order row just to count them, where the projection sends back only the counts.

The tests catch these mistakes:

- The colleague's code from the statement: the right rows, but 1 + N commands (every test with a customer).
- Grouping the orders instead of the customers, so a customer with no orders has no group and goes missing (`small-store`, `nobody-ordered`).
- Counting only paid orders (`busy-customer`, `cancelled-still-counts`).
