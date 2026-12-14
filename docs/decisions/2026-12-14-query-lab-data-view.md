# 14 December 2026: seeing a query lab's data

- **The owner found it hard to see what to query** in Highest spending customers: the model was a bullet list and the examples were raw JSON.
- **Query labs now show "The data"** under the statement: a schema diagram with one card per `DbSet` (columns and types, PK/FK badges, enum values, navigation properties), a line from each foreign key to the key it references (`1` at the key end, a crow's foot at the many end), and the DTO the method returns. Below it, each example is a tab showing its tables as rows, with `Paid` and `Cancelled` as coloured chips, then the rows the query should return.
- **Results show datasets, expected and actual rows as tables too**, instead of JSON.
- The schema lives with the reviewed model in `packages/judge/src/query.ts`, so a new model brings its own diagram. The diagram is HTML cards with an SVG overlay for the links, redrawn on resize: side by side on wide panes, stacked with the links down the left on narrow ones.
- Built in the current app's styling with its theme variables, so it follows light and dark (and the existing high-contrast theme). It uses Flex 2's hairline borders and rounded pills, so it should carry over when that design is built.
- **Not done:** pictures for data-structure challenges (linked lists and trees in algorithms). They need their own view; ask if wanted.
