using System.Collections.Generic;
using System.Linq;

// Plausible mistake: grouping the orders, so a customer with no orders has no group and goes missing.
public List<CustomerOrderCount> OrdersPerCustomer(StoreContext db) =>
    db.Orders
        .GroupBy(o => new { o.Customer.Id, o.Customer.Name })
        .Select(g => new CustomerOrderCount { Id = g.Key.Id, Name = g.Key.Name, Orders = g.Count() })
        .OrderBy(r => r.Name)
        .ThenBy(r => r.Id)
        .ToList();
