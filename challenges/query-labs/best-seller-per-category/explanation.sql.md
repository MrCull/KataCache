Sum each product's paid units, rank the products within their category, and keep the first:

```sql
WITH sales AS (
  SELECT p.Category, p.Name, SUM(l.Quantity) AS Units
  FROM Products AS p
  JOIN OrderLines AS l ON l.ProductId = p.Id
  JOIN Orders AS o ON o.Id = l.OrderId
  WHERE o.Status = 'Paid'
  GROUP BY p.Id, p.Category, p.Name
), ranked AS (
  SELECT Category, Name, Units, ROW_NUMBER() OVER (PARTITION BY Category ORDER BY Units DESC, Name) AS Place
  FROM sales
)
SELECT Category, Name, Units FROM ranked WHERE Place = 1 ORDER BY Units DESC, Category DESC
```

The classic alternative without window functions keeps a product when `NOT EXISTS` a better one in its category: more units, or the same units and an earlier name.

SQLite also allows `SELECT Category, Name, MAX(Units) FROM sales GROUP BY Category`, and fills `Name` from the row with the maximum. It looks right, but when two products tie, SQLite picks one of them for you, and other databases refuse the query.

The tests catch these mistakes:

- Ranking by revenue instead of units (`units-not-revenue`).
- Counting pending or cancelled orders (`small-store`, `nothing-paid`).
- Leaving out the product name tie-break, or relying on `MAX` to choose the name (`ties-in-each-category`).
- Leaving out the Z-to-A category tie-break (`ties-in-each-category`).
