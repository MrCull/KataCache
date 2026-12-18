# 18 December 2026: no SQL guided path, and no EF Core wording for SQL learners

- **No SQL guided path.** The owner doesn't want one, so `challenges/paths/sql.json` (added in #114) is gone. The SQL labs stay in the catalogue, each on its own. The EF Core path was already hidden from the catalogue (`apps/web/src/content/catalogue.ts`), so no path shows at present. The path format and code stay, for a future path.
- **A SQL learner never reads about EF Core.** A lab's summary is shown in every language, so a lab that offers SQL has a summary with no C# terms ("Filter and sort customers in one query"). The `ef-core` and `linq` tags are hidden in SQL, on the catalogue card, the solve page, the "more on this topic" suggestion and the page description; they stay in the data, so searching "ef core" still finds the labs. `content:build` refuses a SQL lab whose summary or `*.sql.md` files mention EF Core, LINQ, `DbSet`, `IQueryable` or Skip and Take.

Amends [Guided paths](2026-12-16-guided-paths.md) and [SQL on query labs](2026-12-17-sql-on-query-labs.md).
