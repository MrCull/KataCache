SELECT CustomerId, SUM(TotalPence) AS TotalPence
FROM Orders WHERE Status = 'Paid'
GROUP BY CustomerId
ORDER BY SUM(TotalPence) DESC, CustomerId LIMIT 3
