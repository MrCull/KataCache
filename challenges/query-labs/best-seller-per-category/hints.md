1. First work out each product's paid units, as a query over `db.Products` that sums the quantities of its paid lines.
2. A product is its category's best seller when no other product in the same category beats it: more units, or the same units and an earlier name.
3. Put the sales query in a variable and use it twice: `sales.Where(x => !sales.Any(y => …))`. Compare names with `y.Name.CompareTo(x.Name) < 0`.
