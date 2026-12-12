# Optional roadmap

These are ideas for later discussion. Keep them out of the first implementation unless requested.


| Priority | Feature | Reason and constraint |
|---|---|---|
| Next | Review queue with spaced repetition | Suggest another attempt after 1, 3, 7 and 21 days. Keep scheduling local. |
| Next | Debug a failing implementation | Reuse test suites, with one reviewed broken starter and a short explanation. |
| Next | Write tests against seeded faults | Grade how many known mutations the tests detect while still accepting the correct solution. Start with C#. |
| Next | Practical .NET collection | Deduplication, event ordering, retry policies, caching and deterministic async exercises using a virtual clock. |
| Later | SQL sibling track | Reuse EF datasets for direct SQLite queries. Compare SQL with LINQ after solving both. |
| Later | Optimisation mode | Count operations or queries under controlled inputs. Avoid hardware-dependent pass marks. |
| Later | Compare languages, Python pack and private backups | Reuse the runner protocol. Keep any sync explicitly opt-in. |

Defer public leaderboards, verified assessments, network-dependent AI and cloud execution. They complicate privacy, cost or trust without helping the core practice loop.
