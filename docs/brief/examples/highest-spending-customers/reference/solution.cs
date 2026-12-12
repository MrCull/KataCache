public IQueryable<CustomerSpend> Solve(ShopContext db)
{
    return db.Orders
        .Where(o => o.Status == OrderStatus.Paid)
        .GroupBy(o => o.CustomerId)
        .Select(g => new CustomerSpend {
            CustomerId = g.Key,
            TotalPence = g.Sum(o => o.TotalPence)
        })
        .OrderByDescending(x => x.TotalPence)
        .ThenBy(x => x.CustomerId)
        .Take(3);
}
