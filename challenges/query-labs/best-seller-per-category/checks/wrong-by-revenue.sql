WITH sales AS (
  SELECT p.Category, p.Name, SUM(l.Quantity) AS Units, SUM(l.Quantity * l.UnitPricePence) AS Revenue
  FROM Products AS p
  JOIN OrderLines AS l ON l.ProductId = p.Id
  JOIN Orders AS o ON o.Id = l.OrderId
  WHERE o.Status = 'Paid'
  GROUP BY p.Id, p.Category, p.Name
), ranked AS (
  SELECT Category, Name, Units, ROW_NUMBER() OVER (PARTITION BY Category ORDER BY Revenue DESC, Name) AS Place FROM sales
)
SELECT Category, Name, Units FROM ranked WHERE Place = 1 ORDER BY Units DESC, Category DESC;
