1. `Where` keeps the rows you want; compare `c.City` with the text directly.
2. Sort with `OrderBy`, then add a second key with `ThenByDescending`.
3. Finish with `Select(c => new CustomerSummary { Id = c.Id, Name = c.Name })`.
