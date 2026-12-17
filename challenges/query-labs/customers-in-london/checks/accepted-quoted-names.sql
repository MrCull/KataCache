-- Double quotes name a table or column; single quotes are text.
SELECT c."Id" AS "CustomerId", c."Name"
FROM "Customers" AS c
WHERE c."City" = 'London'
ORDER BY c."Name" ASC, c."Id" DESC
