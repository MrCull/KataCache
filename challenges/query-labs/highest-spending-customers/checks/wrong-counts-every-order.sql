SELECT CustomerId, SUM(TotalPence) FROM Orders GROUP BY CustomerId ORDER BY 2 DESC, CustomerId LIMIT 3;
