WITH sales AS (
  SELECT p.Category, p.Name, SUM(l.Quantity) AS Units
  FROM Products AS p
  JOIN OrderLines AS l ON l.ProductId = p.Id
  JOIN Orders AS o ON o.Id = l.OrderId
  WHERE o.Status = 'Paid'
  GROUP BY p.Id, p.Category, p.Name
)
SELECT Category, Name, MAX(Units) AS Units FROM sales GROUP BY Category ORDER BY Units DESC, Category DESC;
