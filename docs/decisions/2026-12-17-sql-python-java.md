# 17 December 2026: SQL, Python and Java

The owner asked for three more languages, in priority order: SQL on query labs, then Python and Java on algorithm challenges. Everything still runs in the learner's browser. The agent makes the technical choices; these are the owner's, settled in one interview.

- **Language order on algorithm challenges:** JavaScript, TypeScript, Python, C#, Java. JavaScript stays the default (`2026-12-14-javascript-default.md`). Python goes ahead of C# because it starts faster and more visitors read it.
- **SQL is the default on query labs** for a new visitor. sql.js loads in well under a second, against about 12 MB for .NET, and more people write SQL than EF. The language a learner last opened still wins.
- **SQLite is the dialect**, via sql.js, with a one-line note in the lab saying so. PostgreSQL (PGlite, 5.4 MB, about a 2 s start) is the fallback if labs need Postgres-only syntax.
- **Scope.** Python and Java each appear only once all algorithm challenges have checked reference solutions in that language. SQL goes on every lab whose task is "return these rows". Labs about EF behaviour itself, such as the N+1 lab, stay C# only.
- **No change to the runner's CSP.** The Java compiler's loader calls `new Function`, which `script-src 'self' 'wasm-unsafe-eval'` blocks. We patch our copy of the loader instead of adding `'unsafe-eval'`. If the patch proves impossible, it goes back to the owner.
- **Java needs WebAssembly GC** (Chrome 119+, Firefox 120+, Safari 18.2+). Older browsers aren't supported: Java there says it's time to upgrade the browser, and the other languages keep working.
- **An "Open-source licences" page**, linked from the footer, lists each bundled runtime and its licence. The javac (GPL-2.0 with Classpath exception) source for the exact shipped version is hosted alongside and linked from it. We don't modify Pyodide (MPL-2.0); our patch to the Java loader lives in the repo.
- **Everything is self-hosted.** No runtime loads from a CDN, so learners' code and visits go nowhere new. We own upgrades; if TeaVM stalls, Java stays on its last working version.
- **Logos.** Language logos are fine where they fit the site's style and their owners' trademark rules allow it. The Python logo qualifies; Java gets a plain text label, because Oracle's logo rules don't cover this use.
- **Hosting bandwidth.** A first Python run downloads about 6 MB, and Java about 4 MB. The agent checks the Azure Static Web Apps plan's limits before shipping and goes back to the owner if they come close.
- **No hard cap on languages.** Six is the plan (JavaScript, TypeScript, C#, SQL, Python, Java); a seventh goes back to the owner.

Trade-off: three more runtimes to keep current, and a Java toolchain that is largely one developer's work, in exchange for the languages learners most often ask to practise in.

Amended on 18 December 2026 by [Java in the algorithm track](2026-12-18-java.md): the javac source is linked at its exact revision, not hosted.
