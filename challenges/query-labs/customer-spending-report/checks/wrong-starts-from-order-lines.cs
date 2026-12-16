using System.Linq;

public IQueryable<CustomerReportRow> SpendingReport(StoreContext db) =>
    db.OrderLines
        .Where(l => l.Order.Status == OrderStatus.Paid)
        .GroupBy(l => new { l.Order.CustomerId, l.Order.Customer.Name })
        .Select(g => new CustomerReportRow
        {
            CustomerId = g.Key.CustomerId,
            Name = g.Key.Name,
            PaidOrders = g.Select(l => l.OrderId).Distinct().Count(),
            SpentPence = g.Sum(l => l.Quantity * l.UnitPricePence),
            LargestOrderPence = g.GroupBy(l => l.OrderId).Select(o => o.Sum(l => l.Quantity * l.UnitPricePence)).Max(),
        })
        .OrderByDescending(r => r.SpentPence)
        .ThenBy(r => r.Name);
