using System.Linq;

public IQueryable<OrderTotal> OrderTotals(StoreContext db) =>
    db.Orders
        .Select(o => new OrderTotal
        {
            OrderId = o.Id,
            CustomerName = o.Customer.Name,
            TotalPence = o.Lines.Sum(l => l.Quantity * l.UnitPricePence),
        })
        .OrderByDescending(t => t.TotalPence)
        .ThenByDescending(t => t.OrderId);
