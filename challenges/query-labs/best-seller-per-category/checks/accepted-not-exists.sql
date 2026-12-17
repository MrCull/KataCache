WITH sales AS (
  SELECT p.Category, p.Name, SUM(l.Quantity) AS Units
  FROM Products AS p
  JOIN OrderLines AS l ON l.ProductId = p.Id
  JOIN Orders AS o ON o.Id = l.OrderId AND o.Status = 'Paid'
  GROUP BY p.Id
)
SELECT x.Category, x.Name, x.Units
FROM sales AS x
WHERE NOT EXISTS (
  SELECT 1 FROM sales AS y
  WHERE y.Category = x.Category AND (y.Units > x.Units OR (y.Units = x.Units AND y.Name < x.Name))
)
ORDER BY x.Units DESC, x.Category DESC;
