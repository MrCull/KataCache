1. Start with the paid order lines. How can you get one total quantity per product?
2. A product is its category's best seller when no other product in the same category beats it: more units, or the same units and an earlier name.
3. Put the sales query in a variable and use it twice: `sales.Where(x => !sales.Any(y => …))`. Compare names with `y.Name.CompareTo(x.Name) < 0`.
