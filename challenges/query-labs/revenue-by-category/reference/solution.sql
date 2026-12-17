SELECT p.Category, SUM(l.Quantity * l.UnitPricePence) AS RevenuePence
FROM OrderLines AS l
JOIN Orders AS o ON o.Id = l.OrderId
JOIN Products AS p ON p.Id = l.ProductId
WHERE o.Status = 'Paid'
GROUP BY p.Category
ORDER BY RevenuePence DESC, p.Category;
