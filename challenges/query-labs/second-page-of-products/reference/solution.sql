SELECT Id, Name, PricePence
FROM Products
ORDER BY PricePence DESC, Name
LIMIT 3 OFFSET 3;
