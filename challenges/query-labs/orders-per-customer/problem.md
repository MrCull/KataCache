# Orders per customer

Return every customer with how many orders they've placed, as `CustomerOrderCount` rows with their `Id`, `Name` and `Orders` count.

- Every order counts, whatever its `Status`.
- A customer with no orders is still in the result, with `0`. A store with no customers returns an empty list.
- Sort by `Name`, A to Z, then by `Id`, smallest first. Two customers in different cities can share a name.

This lab returns a `List`, not a query, so you can write any C# you like. But it must still run as one SQL `SELECT`. A colleague's first try gives the right rows:

```csharp
var customers = db.Customers.OrderBy(c => c.Name).ThenBy(c => c.Id).ToList();
return customers
    .Select(c => new CustomerOrderCount { Id = c.Id, Name = c.Name, Orders = db.Orders.Count(o => o.CustomerId == c.Id) })
    .ToList();
```

`ToList()` on the first line runs one query for the customers. The `Select` after it is plain C# over that list, so `db.Orders.Count(...)` runs one more query for each customer: 1 + N queries for N customers, so 7 for the small store's 6 customers and 10,001 for 10,000. That's the N+1 problem, and it fails this lab. **View SQL** on any test shows every command your code ran.

The **Data** tab shows the store's four tables, how they join, and each example's rows.

- In the small store, Ada has no orders and Cal has two, so the result starts `(5, Ada, 0)`, `(2, Bea, 1)`, `(3, Cal, 2)`.
- In the second example, Max's paid, cancelled and pending orders all count: `(2, Max, 3)`.

Each test has at most 12 customers, 10 products, 14 orders and 25 order lines. IDs are positive, and names and cities are case-sensitive text.
