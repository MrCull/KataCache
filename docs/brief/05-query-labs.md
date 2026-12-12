# EF Core query labs

> Proposed approach. Preserve the [core outcomes](OUTCOMES.md) and improve the details where evidence supports a change.

Start with a fixed, reviewed model. Ship the model assembly with the runner. New exercises choose registered models and declarative seed data. Adding a new model or custom judge requires a separate code review.

Use EF Core with a browser-compatible SQLite build. Try a statically linked SQLite provider and a fresh open `Data Source=:memory:` connection per dataset, kept open until verification completes. Prove compatibility with the published runtime. If linking fails, evaluate a dedicated WASM SQLite provider with disposable storage and confirm its cancellation, worker and isolation requirements. Never require access to a learner's real database.

**Worked example | Highest spending customers**

- Given Customer(Id, Name), Order(Id, CustomerId, Status, TotalPence) and Customer.Orders, return the three customers with greatest paid spend. Ignore cancelled orders, omit customers without paid orders and break ties by ascending customer ID.
- Supply `IQueryable<CustomerSpend> Solve(ShopContext db)` and a DTO with CustomerId and TotalPence. Learner returns the expression. The harness materialises once, using a fresh read-only query context after seeding. Capture commands via interception, excluding setup and verification.
- Dataset A has paid amounts of 500 and 700 for customer 1, 1,200 for customer 2, a cancelled 9,000 for customer 3 and no orders for customer 4. Expected result is `[(1,1200),(2,1200)]`. Dataset B adds higher and lower totals, enough to test Take(3). Dataset C has no paid orders.
- Display expected and actual rows, executed SQL, command count and translation failures. Require one SELECT for this lab, deterministic ordering and correct rows on every dataset. Reject materialising before the returned query, non-provider queries and writes. Inspect query shape where the lesson requires server-side work. SQL text equality is too brittle.
- Explain SQLite-specific translation differences. Use integer pennies for sums, explicit UTC conventions and declared null/case semantics. Avoid SQL Server-specific behaviour. Do not claim timing or query plans predict production performance.

## What the grader can prove

Separate the results into three named checks. Show each learner the evidence for failures.

| Check | Evidence | Example failure |
|---|---|---|
| Result | Compare ordered DTO fields for each independent dataset | Three rows correct but tied IDs reversed |
| Query contract | Inspect returned provider and expression, then capture executed commands during Solve and materialisation | ToList followed by AsQueryable, a second SELECT or mutation |
| SQL behaviour | Per-exercise rule for grouping, sorting or limiting where promised, supported by command capture and negative controls | Limiting after materialisation |

One command can fetch an entire table. EF also permits client evaluation in parts of the final projection. Treat command count as one measurement. Avoid claiming the entire calculation ran server-side unless the specific lesson's evidence supports it. Expose inconclusive evidence as a diagnostic. Where compulsory, disable the lesson until the grader can decide reliably. ToQueryString is useful for preview. Capture the actual command separately. Do not require the learner's SQL to match the reference spelling.

### Fixture contract for shop-v1

Map Status using a string conversion to match the independent SQL oracle. Use integer keys, required fields, a foreign key from Orders.CustomerId to Customers.Id and a writable CustomerSpend DTO. Seed in a separate context. Clear tracked entities and start command capture before invoking Solve. Set SQLite query_only after setup, use a fresh read context and discard the entire database after each case. This is a guard against mistakes, not a security boundary. Do not accept learner connection strings.

- A catches missing status filters, aggregation and ordering of ties.
- B places a tie across the third-place cutoff. Sorting by spend alone is insufficient. Exercise several deterministic insertion orders.
- C requires an empty result. An outer join projecting every customer fails.
- D separates a zero paid total from no paid orders. Filtering on total greater than zero fails.

Test an equivalent query using navigation properties. Permit equivalent query shapes unless a specific operator is part of the lesson. Test missing Take, a local helper in a predicate, loading before grouping and premature enumeration. Check the oracle against the [sample pack](examples/highest-spending-customers/problem.md). The oracle only establishes expected rows. The actual EF provider must still be verified.

### Model expansion

Shop-v1 supports the worked problem. Add Order.PlacedUtc, OrderLine, Product, Category, Shop and optional CustomerContact in a separately versioned shop-v2 assembly for the full syllabus. Store time boundaries as UTC, declare case sensitivity and add equal-timestamp fixtures. Offer the N+1 lesson a separate materialising harness that counts commands while enumerating. An IQueryable-only signature would prevent illustrating the very mistake being taught.
