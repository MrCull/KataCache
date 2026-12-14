using System.Linq;

public IQueryable<ProductRow> SecondPageOfProducts(StoreContext db) =>
    db.Products
        .Select(p => new ProductRow { Id = p.Id, Name = p.Name, PricePence = p.PricePence })
        .OrderByDescending(p => p.PricePence)
        .ThenBy(p => p.Name)
        .Skip(3)
        .Take(3);
