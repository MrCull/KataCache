SELECT l.OrderId, p.Name, l.Quantity
FROM OrderLines l, Products p
WHERE p.Id = l.ProductId AND l.OrderId IN (SELECT Id FROM Orders WHERE Status = 'Paid')
ORDER BY 1, 2;
