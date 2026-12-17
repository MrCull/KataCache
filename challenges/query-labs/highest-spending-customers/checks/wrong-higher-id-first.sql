SELECT CustomerId, SUM(TotalPence) FROM Orders WHERE Status = 'Paid' GROUP BY CustomerId ORDER BY 2 DESC, CustomerId DESC LIMIT 3;
