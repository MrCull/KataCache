using System.Linq;

public IQueryable<LineSummary> PaidOrderLines(StoreContext db) =>
    db.OrderLines.Where(l => l.Order.Status == OrderStatus.Paid).ToList()
        .Select(l => new LineSummary { OrderId = l.OrderId, ProductName = db.Products.Single(p => p.Id == l.ProductId).Name, Quantity = l.Quantity })
        .OrderBy(s => s.OrderId).ThenBy(s => s.ProductName).AsQueryable();
