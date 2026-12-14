using System.Linq;

public IQueryable<LineSummary> PaidOrderLines(StoreContext db) =>
    db.OrderLines
        .Where(l => l.Order.Status == OrderStatus.Paid)
        .OrderBy(l => l.OrderId)
        .ThenBy(l => l.Product.Name)
        .Select(l => new LineSummary { OrderId = l.OrderId, ProductName = l.Product.Name, Quantity = l.Quantity });
