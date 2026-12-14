using System.Linq;

public IQueryable<CustomerSummary> CustomersInLondon(StoreContext db) =>
    db.Customers.Where(c => c.City == "London").OrderBy(c => c.Name).Select(c => new CustomerSummary { Id = c.Id, Name = c.Name });
