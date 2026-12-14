using System.Linq;

public IQueryable<CustomerSummary> CustomersWhoNeverOrdered(StoreContext db) =>
    db.Customers
        .Where(c => !db.Orders.Any(o => o.CustomerId == c.Id))
        .OrderBy(c => c.City)
        .ThenBy(c => c.Name)
        .Select(c => new CustomerSummary { Id = c.Id, Name = c.Name });
