---
name: edit-character
description: Use when revising an existing character entry in the active work vault.
---

# Edit Character

Use when the user wants to change an existing character entry.

## Required Agents
- `character-editor`

Rules:
- `rules/factual-sentence-policy.md`
- `rules/ontology-ssot-policy.md`
- `rules/character-world-entry-policy.md`

Inputs:
- Existing character id, name, or Markdown path.
- Requested canon changes.

Context:
- Read `.pineapplepen/project.json`.
- Load the target Markdown entry and related canon.
- Use `.pineapplepen/context` and `.pineapplepen/index` for lookup support.

Steps:
1. Confirm the target source-of-truth Markdown file.
2. Delegate impact review to `agents/ontology-curator.md`.
3. Delegate edit preparation to `agents/character-editor.md`.
4. Apply only the requested canon changes.
5. Rebuild affected `.pineapplepen/index` files.
6. Append evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- Edited file path.
- Changed facts.
- Relationship updates.
- Remaining risks.

Validation:
- Stable ids are preserved unless a migration is recorded.
- Contradictions are resolved or explicitly reported.
