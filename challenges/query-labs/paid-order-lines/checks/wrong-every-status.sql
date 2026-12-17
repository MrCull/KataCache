SELECT l.OrderId, p.Name, l.Quantity
FROM OrderLines AS l
JOIN Products AS p ON p.Id = l.ProductId
ORDER BY l.OrderId, p.Name;
