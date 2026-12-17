1. Work in two steps. First, each paid order's total: a query over `Orders` that sums its lines, keeping orders with no lines.
2. Name that step with `WITH totals AS (…)`, then join every customer to it with a `LEFT JOIN`, so customers with no paid orders keep their row.
3. Put the status test where it can't drop customers: inside the first step, or in the join's `ON`, never in the outer `WHERE`.
4. `COUNT` of a column skips `NULL`s, but `SUM` and `MAX` of nothing are `NULL`: wrap them in `COALESCE(…, 0)`.
