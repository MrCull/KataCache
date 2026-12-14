using System.Linq;

public IQueryable<CustomerSummary> CustomersInLondon(StoreContext db) =>
    from c in db.Customers
    where c.City == "London"
    orderby c.Name, c.Id descending
    select new CustomerSummary { Id = c.Id, Name = c.Name };
