1. First work out each product's paid units: join products, lines and orders, keep the paid ones, and group by product.
2. "The top row in each group" is what window functions are for: `ROW_NUMBER() OVER (PARTITION BY … ORDER BY …)` numbers the rows within each category.
3. Name each step with `WITH`, keep the rows numbered 1, and sort the result. The tie-break goes inside the window's `ORDER BY`.
