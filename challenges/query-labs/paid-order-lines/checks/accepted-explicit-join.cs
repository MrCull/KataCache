using System.Linq;

public IQueryable<LineSummary> PaidOrderLines(StoreContext db) =>
    from l in db.OrderLines
    join o in db.Orders on l.OrderId equals o.Id
    join p in db.Products on l.ProductId equals p.Id
    where o.Status == OrderStatus.Paid
    orderby l.OrderId, p.Name
    select new LineSummary { OrderId = l.OrderId, ProductName = p.Name, Quantity = l.Quantity };
