using System.Collections.Generic;
using Microsoft.EntityFrameworkCore;
using System.Linq;

// Another correct approach: Include loads every customer's orders in the same single query (a join),
// then the counting happens in C#. It loads more rows than the reference, but it's still one query.
public List<CustomerOrderCount> OrdersPerCustomer(StoreContext db) =>
    db.Customers
        .Include(c => c.Orders)
        .OrderBy(c => c.Name)
        .ThenBy(c => c.Id)
        .ToList()
        .Select(c => new CustomerOrderCount { Id = c.Id, Name = c.Name, Orders = c.Orders.Count })
        .ToList();
