using System.Linq;

public IQueryable<CustomerSpend> HighestSpenders(ShopContext db) =>
    db.Customers
        .Where(c => c.Orders.Any(o => o.Status == OrderStatus.Paid))
        .Select(c => new CustomerSpend
        {
            CustomerId = c.Id,
            TotalPence = c.Orders.Where(o => o.Status == OrderStatus.Paid).Sum(o => o.TotalPence),
        })
        .OrderByDescending(s => s.TotalPence)
        .ThenBy(s => s.CustomerId)
        .Take(3);
