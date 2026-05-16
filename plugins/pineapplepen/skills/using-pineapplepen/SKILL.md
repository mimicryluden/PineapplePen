---
name: using-pineapplepen
description: Use when starting or resuming PineapplePen fiction work, choosing a PineapplePen work vault, loading project context, or deciding which PineapplePen writing skill applies.
---

# Using PineapplePen

Use this first when a session touches a PineapplePen fiction project.

## Required Agents
- None

Rules:
- `rules/ontology-ssot-policy.md`
- `rules/factual-sentence-policy.md`
- `rules/agent-orchestration-policy.md`

Steps:
1. Identify the active work vault under `projects/<work-id>`, or ask for the work id when no active vault is discoverable.
2. Load `AGENTS.md`, `CLAUDE.md`, and `CODEX.md` from the active work vault when present.
3. Read `.pineapplepen/project.json`, `.pineapplepen/context`, `.pineapplepen/index`, and relevant Markdown source files before changing canon or drafting.
4. Route to the narrowest PineapplePen skill: `add-work`, `add-character`, `edit-character`, `add-world`, `edit-world`, `learn-style`, `write-story`, or `verify-story-consistency`.
5. Keep canon entries affirmative, compact, and source-of-truth oriented.
6. Save outputs and evidence in the work vault, then update indexes or logs when the chosen skill requires it.

Validation:
- Do not treat another work vault as context unless explicitly selected.
- Do not draft story text without injecting canon, style, previous story, and planned next-story context.
- Do not let the drafting agent approve its own story output.
