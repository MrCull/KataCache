using System.Linq;

public IQueryable<CustomerSpend> HighestSpenders(ShopContext db) =>
    db.Orders.ToList()
        .Where(o => o.Status == OrderStatus.Paid)
        .GroupBy(o => o.CustomerId)
        .Select(g => new CustomerSpend { CustomerId = g.Key, TotalPence = g.Sum(o => o.TotalPence) })
        .OrderByDescending(s => s.TotalPence)
        .ThenBy(s => s.CustomerId)
        .Take(3)
        .AsQueryable();
