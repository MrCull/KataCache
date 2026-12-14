using System.Linq;

public IQueryable<CustomerSpend> HighestSpenders(ShopContext db) =>
    db.Orders
        .Where(o => o.Status == OrderStatus.Paid)
        .GroupBy(o => o.CustomerId)
        .Select(g => new CustomerSpend { CustomerId = g.Key, TotalPence = g.Sum(o => o.TotalPence) })
        .OrderByDescending(s => s.TotalPence)
        .ThenByDescending(s => s.CustomerId)
        .Take(3);
