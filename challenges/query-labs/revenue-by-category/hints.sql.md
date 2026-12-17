1. Join each line to its order, for the status, and to its product, for the category.
2. `GROUP BY` the category and `SUM` what each line earned.
3. You can sort by an aggregate: `ORDER BY SUM(…) DESC`, or by the column's position, `ORDER BY 2 DESC`. Then add the tie-break.
