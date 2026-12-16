using System.Linq;

public IQueryable<CustomerReportRow> SpendingReport(StoreContext db) =>
    db.Customers
        .Where(c => c.Orders.Any(o => o.Status == OrderStatus.Paid))
        .Select(c => new CustomerReportRow
        {
            CustomerId = c.Id,
            Name = c.Name,
            PaidOrders = c.Orders.Count(o => o.Status == OrderStatus.Paid),
            SpentPence = c.Orders.Where(o => o.Status == OrderStatus.Paid).SelectMany(o => o.Lines).Sum(l => l.Quantity * l.UnitPricePence),
            LargestOrderPence = c.Orders.Where(o => o.Status == OrderStatus.Paid).Max(o => o.Lines.Sum(l => l.Quantity * l.UnitPricePence)),
        })
        .OrderByDescending(r => r.SpentPence)
        .ThenBy(r => r.Name);
