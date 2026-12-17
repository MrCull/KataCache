1. Everything you need is in `Orders`: keep the paid ones and group them by customer.
2. Grouping only paid orders already leaves out customers who have none. Don't filter on the total.
3. Sort by the sum, then by the customer ID, and finish with `LIMIT 3`.
