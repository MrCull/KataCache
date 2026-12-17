using System.Collections.Generic;
using System.Linq;

// The colleague's code from the statement, the classic N+1: right rows, but one query
// for the customers and one more for each customer's orders.
public List<CustomerOrderCount> OrdersPerCustomer(StoreContext db)
{
    var customers = db.Customers.OrderBy(c => c.Name).ThenBy(c => c.Id).ToList();
    return customers
        .Select(c => new CustomerOrderCount { Id = c.Id, Name = c.Name, Orders = db.Orders.Count(o => o.CustomerId == c.Id) })
        .ToList();
}
