SELECT Id, Name FROM Customers WHERE Id NOT IN (SELECT CustomerId FROM Orders) ORDER BY City, Name;
