-- SQLite's short form: LIMIT offset, count.
SELECT Id, Name, PricePence FROM Products ORDER BY PricePence DESC, Name LIMIT 3, 3;
