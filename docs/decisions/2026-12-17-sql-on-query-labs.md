# 17 December 2026: how SQL works on query labs

The owner chose SQL as the default on query labs, with SQLite as the dialect (`2026-12-17-sql-python-java.md`). These are the agent's technical choices for it.

- **sql.js 1.17.0, self-hosted, in its own worker.** About 0.7 MB of WebAssembly (0.36 MB gzipped), and it starts in tens of milliseconds, so the runner starts a fresh worker for every run, like JavaScript. Stop and the time limit terminate it, which is the only way to end a query that never returns. It runs under the runner's CSP unchanged (`'wasm-unsafe-eval'` was already allowed).
- **One execution module for the browser and CI.** `@practice/sql-exec` seeds a fresh in-memory database per case, sets `PRAGMA query_only`, and runs the learner's SQL. `challenge:check` uses it too, so SQL references and checks are tested on the engine learners use.
- **The app sends the model; the runner knows no models.** The execute request carries the `CREATE TABLE` statements and how each dataset key maps to a column. Table and column names are checked as plain identifiers before they reach SQL.
- **The schema is EF Core's.** Tables are named after the `DbSet`s, columns after the properties, enums are stored as text, and keys are declared. It is generated from the same reviewed model as the C# harness, so the two languages read the same data and share `cases.json`.
- **Columns are matched by position.** Names don't matter, so `COUNT(*)` needs no alias, and the learner isn't graded on matching EF's DTO property names. A wrong column count or a value of the wrong kind (a fraction or NULL where a whole number is expected) is invalid output, with a message naming the columns, or the row and column.
- **The Query contract for SQL is one statement, and a `SELECT`.** EF Core's version counts the commands EF ran; for SQL, the learner writes the command, so the judge counts statements instead. Only the first statement runs; with more than one, nothing is graded and the message explains the rule. Writes fail on the read-only database, with a message in plain words.
- **A runaway query stops at 10,000 rows**, well beyond any lab's result, so a bad join can't fill memory before the time limit ends it.
- **SQL learners get their own wording.** `problem.sql.md`, `hints.sql.md` and `explanation.sql.md` replace the EF Core text in SQL, and the Data tab shows tables and SQLite types without navigations. The checker requires the three files on a lab that offers both languages.
- **SQL joins the welcome and catalogue language choice**, so a learner who only wants SQL sees only the labs. The first-visit introduction stays on algorithm languages, since its lesson is an algorithm challenge.

Trade-off: SQLite's dialect differs from PostgreSQL and SQL Server in small ways (`||` for concatenation, no `TOP`), which the one-line SQLite note in each lab names.

Amended on 18 December 2026 by [No EF Core wording for SQL learners](2026-12-18-sql-wording-no-sql-path.md).
