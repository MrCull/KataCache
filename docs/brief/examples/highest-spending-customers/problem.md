# Highest spending customers

Return up to three customers ranked by total paid spend, highest first. Break ties by ascending customer ID. Exclude customers without paid orders. Zero-value paid orders count. Return an IQueryable for one SQL SELECT. The harness enumerates it once.

Customer has Id and Name. Order has Id, CustomerId, Status (Paid or Cancelled) and TotalPence. CustomerSpend has writable integer CustomerId and TotalPence. IDs are positive. Sums fit signed 32 bits. Fixture arrays follow this field order. Outputs are ordered pairs of customer ID and total pence.

Two paid orders of 500 and 700 for customer 1 tie with 1,200 for customer 2. Return [[1,1200],[2,1200]]. If every order is cancelled, return [].
