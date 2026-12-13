# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

This repo is **single-context**: one product (KataCache), even though the code is split into npm workspaces (`apps/*`, `packages/*`). The workspaces are technical layers, not separate domains, so there is one `CONTEXT.md` at the root.

## Before exploring, read these

- **`CONTEXT.md`** at the repo root: the glossary.
- **`docs/decisions.md`**: this repo's decision record. It overrides the brief, so read it before changing scope, hosting, security headers or language order. Treat its entries the way the skills treat ADRs.
- **`docs/brief/`** (start at `OUTCOMES.md`): the owner's spec, when the work touches product behaviour.

If `CONTEXT.md` doesn't exist yet, **proceed silently**. Don't flag its absence; don't suggest creating it upfront. The `/domain-modeling` skill creates it lazily when terms actually get resolved.

## Recording decisions

Record a new decision as a dated entry at the bottom of `docs/decisions.md` (the trade-off and the evidence), not as a file under `docs/adr/`. One decision log keeps the "decisions override the brief" rule simple.

## File structure

```
/
├── CONTEXT.md            ← glossary (created lazily)
├── docs/
│   ├── decisions.md      ← decision record (ADR equivalent)
│   └── brief/            ← owner's spec
├── apps/                 ← web, runner
└── packages/             ← content, contracts, js-exec, judge
```

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `CONTEXT.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag decision conflicts

If your output contradicts an entry in `docs/decisions.md`, surface it explicitly rather than silently overriding:

> _Contradicts the "two Azure Static Web Apps" hosting decision, but worth reopening because…_
