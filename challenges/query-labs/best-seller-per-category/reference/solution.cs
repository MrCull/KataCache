using System.Linq;

public IQueryable<CategoryBestSeller> BestSellerPerCategory(StoreContext db)
{
    var sales = db.OrderLines
        .Where(line => line.Order.Status == OrderStatus.Paid)
        .GroupBy(line => new { line.ProductId, line.Product.Category, line.Product.Name })
        .Select(group => new
        {
            group.Key.Category,
            group.Key.Name,
            Units = group.Sum(line => line.Quantity),
        });

    return sales
        .Where(product => !sales.Any(other =>
            other.Category == product.Category &&
            (other.Units > product.Units ||
             (other.Units == product.Units && other.Name.CompareTo(product.Name) < 0))))
        .OrderByDescending(product => product.Units)
        .ThenByDescending(product => product.Category)
        .Select(product => new CategoryBestSeller
        {
            Category = product.Category,
            ProductName = product.Name,
            UnitsSold = product.Units,
        });
}
