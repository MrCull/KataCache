1. `WHERE` keeps the rows you want. In this database, `=` compares cities exactly. SQLite's default `LIKE` ignores case for ASCII letters.
2. `ORDER BY` takes several keys, each with its own direction: `ORDER BY a, b DESC`.
3. Select just the two columns the result needs, with `Id` first: columns are matched by position.
