using System.Linq;

public IQueryable<CategoryBestSeller> BestSellerPerCategory(StoreContext db)
{
    var sales = db.Products
        .Select(p => new { p.Category, p.Name, Units = p.Lines.Where(l => l.Order.Status == OrderStatus.Paid).Sum(l => l.Quantity), Revenue = p.Lines.Where(l => l.Order.Status == OrderStatus.Paid).Sum(l => l.Quantity * l.UnitPricePence) })
        .Where(x => x.Units > 0);
    return sales
        .Where(x => !sales.Any(y => y.Category == x.Category && (y.Revenue > x.Revenue || (y.Revenue == x.Revenue && y.Name.CompareTo(x.Name) < 0))))
        .Select(x => new CategoryBestSeller { Category = x.Category, ProductName = x.Name, UnitsSold = x.Units })
        .OrderByDescending(b => b.UnitsSold)
        .ThenByDescending(b => b.Category);
}
