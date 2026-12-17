SELECT CustomerId, SUM(TotalPence) FROM Orders WHERE Status = 'Paid' GROUP BY CustomerId HAVING SUM(TotalPence) > 0 ORDER BY 2 DESC, CustomerId LIMIT 3;
