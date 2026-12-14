using System.Linq;

public IQueryable<CustomerSummary> CustomersInLondon(StoreContext db) =>
    db.Customers
        .Where(c => c.City == "London")
        .OrderBy(c => c.Name)
        .ThenByDescending(c => c.Id)
        .Select(c => new CustomerSummary { Id = c.Id, Name = c.Name });
