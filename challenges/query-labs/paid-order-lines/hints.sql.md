1. Start from `OrderLines`: each row of the result is one line.
2. Join `Orders` on the line's `OrderId` for the status, and `Products` on its `ProductId` for the name.
3. Text comparisons are case-sensitive: the status is `'Paid'`, with a capital P.
