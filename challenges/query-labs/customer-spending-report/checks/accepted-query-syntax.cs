using System.Linq;

public IQueryable<CustomerReportRow> SpendingReport(StoreContext db) =>
    from c in db.Customers
    let paid = c.Orders.Where(o => o.Status == OrderStatus.Paid)
    let spent = paid.SelectMany(o => o.Lines).Sum(l => (long)l.Quantity * l.UnitPricePence)
    orderby spent descending, c.Name
    select new CustomerReportRow
    {
        CustomerId = c.Id,
        Name = c.Name,
        PaidOrders = paid.Count(),
        SpentPence = spent,
        LargestOrderPence = paid.Max(o => (long?)o.Lines.Sum(l => (long)l.Quantity * l.UnitPricePence)) ?? 0,
    };
