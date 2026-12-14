using System.Linq;

public IQueryable<OrderTotal> OrderTotals(StoreContext db) =>
    db.Orders.AsEnumerable()
        .Select(o => new OrderTotal
        {
            OrderId = o.Id,
            CustomerName = db.Customers.Single(c => c.Id == o.CustomerId).Name,
            TotalPence = db.OrderLines.Where(l => l.OrderId == o.Id).Sum(l => l.Quantity * l.UnitPricePence),
        })
        .OrderByDescending(t => t.TotalPence).ThenByDescending(t => t.OrderId)
        .AsQueryable();
