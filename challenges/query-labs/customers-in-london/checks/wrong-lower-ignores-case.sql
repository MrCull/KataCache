SELECT Id, Name
FROM Customers
WHERE lower(City) = 'london'
ORDER BY Name, Id DESC;
