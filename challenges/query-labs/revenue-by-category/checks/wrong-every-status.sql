SELECT p.Category, SUM(l.Quantity * l.UnitPricePence)
FROM OrderLines AS l
JOIN Products AS p ON p.Id = l.ProductId
GROUP BY p.Category
ORDER BY 2 DESC, p.Category;
