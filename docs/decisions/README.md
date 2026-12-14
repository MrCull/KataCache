# Decisions

What we've agreed since the brief. These files pin or override `docs/brief/`, and a later file wins over an earlier one. Read the ones that touch your change before changing scope, hosting, security headers or language order.

## Recording a decision

Add a new file, `YYYY-MM-DD-short-slug.md`, starting with `# <date>: <title>`. Give the trade-off and the evidence. One file per decision means parallel PRs never edit the same lines, so they never conflict here.

When a decision reverses an older one, add a one-line note with a link at the end of the older file, saying when it was reversed.
