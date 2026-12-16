using System.Linq;

public IQueryable<CustomerReportRow> SpendingReport(StoreContext db) =>
    db.Customers
        .Select(c => new CustomerReportRow
        {
            CustomerId = c.Id,
            Name = c.Name,
            PaidOrders = c.Orders.Count(o => o.Status == OrderStatus.Paid),
            SpentPence = c.Orders
                .Where(o => o.Status == OrderStatus.Paid)
                .SelectMany(o => o.Lines)
                .Sum(l => l.Quantity * l.UnitPricePence),
            LargestOrderPence = c.Orders
                .Where(o => o.Status == OrderStatus.Paid)
                .Select(o => (long?)o.Lines.Sum(l => l.Quantity * l.UnitPricePence))
                .Max() ?? 0,
        })
        .OrderByDescending(r => r.SpentPence)
        .ThenBy(r => r.Name);
