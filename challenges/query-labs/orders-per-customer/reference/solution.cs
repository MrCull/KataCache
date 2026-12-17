using System.Collections.Generic;
using System.Linq;

public List<CustomerOrderCount> OrdersPerCustomer(StoreContext db) =>
    db.Customers
        .OrderBy(c => c.Name)
        .ThenBy(c => c.Id)
        .Select(c => new CustomerOrderCount { Id = c.Id, Name = c.Name, Orders = c.Orders.Count() })
        .ToList();
