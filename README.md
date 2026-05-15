# PineapplePen

PineapplePen is an agent-first fiction writing system for Codex and Claude.

It uses plugin-style skills, rules, agents, and hooks to manage isolated Obsidian work vaults. PineapplePen is plugin-internal runtime code; there is no standalone user-facing CLI.

## MVP

- Work vault template under `projects/<work-id>/`.
- Project-local `AGENTS.md`, `CLAUDE.md`, and `CODEX.md` for Codex and Claude context.
- Markdown source of truth for project, ontology, style, and story material.
- Creation pipeline from keywords through synopsis.
- Character and world ontology entries as canonical Markdown.
- `.pineapplepen` metadata, state, log, context, and index directory/files.
- Lightweight graph, search, and backlink indexes rebuilt from Markdown.

## Work Vault Shape

```text
projects/<work-id>/
  AGENTS.md
  CLAUDE.md
  CODEX.md
  .obsidian/
  .pineapplepen/
    project.json
    creation-state.json
    skill-runs.jsonl
    context/
    state/
    index/
    sessions/
  00_project/
  10_ontology/
  20_style/
  30_story/
```

## Verification

Run:

```sh
npm run verify
```
