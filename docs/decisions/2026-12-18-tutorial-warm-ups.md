# 18 December 2026: the tutorial starts with the warm-up, and SQL gets one

The owner asked for every language's tutorial to start with the warm-up, Add up two numbers, and for SQL, which had no tutorial, to get one that starts with a very simple query.

- **The tutorial's first challenge is the language's warm-up.** It used to be Biggest value for every language but SQL. Now the dialog asks which answer returns the sum (`a - b` or `a + b`) and opens Add up two numbers. Biggest value stays in Basics.
- **SQL has a tutorial and its own warm-up, List every customer.** It asks for `SELECT Id, Name FROM Customers ORDER BY Id`, on the store database the other SQL labs use. The tutorial's wrong answer reads from `Products`, which has an `Id` and a `Name` too, so it runs and fails the tests rather than showing an error. The lab is SQL only: C# learners already have Add up two numbers.
- **Each language has exactly one Warm-up**, the tutorial's challenge; a unit test pins this. The catalogue's warm-up filter in SQL shows List every customer.
- This isn't a guided path: the owner still doesn't want a SQL path ([No SQL guided path](2026-12-18-sql-wording-no-sql-path.md)).

Amends [First challenge](2026-12-17-first-challenge.md) and [Difficulty ladder](2026-12-18-difficulty-ladder.md).

Amended on 18 December 2026 by [Tutorial level](2026-12-18-tutorial-level.md).
