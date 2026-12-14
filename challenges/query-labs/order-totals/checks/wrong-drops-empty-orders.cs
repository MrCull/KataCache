using System.Linq;

public IQueryable<OrderTotal> OrderTotals(StoreContext db) =>
    db.OrderLines.GroupBy(l => new { l.OrderId, l.Order.Customer.Name })
        .Select(g => new OrderTotal { OrderId = g.Key.OrderId, CustomerName = g.Key.Name, TotalPence = g.Sum(l => l.Quantity * l.UnitPricePence) })
        .OrderByDescending(t => t.TotalPence).ThenByDescending(t => t.OrderId);
