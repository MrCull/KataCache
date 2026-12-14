using System.Linq;

public IQueryable<CategoryRevenue> RevenueByCategory(StoreContext db) =>
    db.OrderLines
        .Where(l => l.Order.Status == OrderStatus.Paid)
        .GroupBy(l => l.Product.Category)
        .Select(g => new CategoryRevenue { Category = g.Key, RevenuePence = g.Sum(l => l.Quantity * l.UnitPricePence) })
        .OrderByDescending(r => r.RevenuePence)
        .ThenBy(r => r.Category);
