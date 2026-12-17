SELECT o.Id,
  (SELECT Name FROM Customers WHERE Id = o.CustomerId),
  COALESCE((SELECT SUM(Quantity * UnitPricePence) FROM OrderLines WHERE OrderId = o.Id), 0) AS Total
FROM Orders AS o
ORDER BY Total DESC, o.Id DESC;
