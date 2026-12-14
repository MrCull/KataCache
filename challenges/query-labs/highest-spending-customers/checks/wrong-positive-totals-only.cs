using System.Linq;

public IQueryable<CustomerSpend> HighestSpenders(ShopContext db) =>
    db.Orders
        .Where(o => o.Status == OrderStatus.Paid)
        .GroupBy(o => o.CustomerId)
        .Select(g => new CustomerSpend { CustomerId = g.Key, TotalPence = g.Sum(o => o.TotalPence) })
        .Where(s => s.TotalPence > 0)
        .OrderByDescending(s => s.TotalPence)
        .ThenBy(s => s.CustomerId)
        .Take(3);
