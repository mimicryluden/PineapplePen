---
name: edit-world
description: Use when revising a world, place, rule, institution, event, or artifact entry.
---

# Edit World

Use when the user wants to change a worldbuilding source-of-truth entry.

## Required Agents
- `world-editor`

Rules:
- `rules/factual-sentence-policy.md`
- `rules/ontology-ssot-policy.md`
- `rules/character-world-entry-policy.md`

Inputs:
- Existing world entity id, name, or Markdown path.
- Requested changes.

Context:
- Read `.pineapplepen/project.json`.
- Load target Markdown and related canon.
- Use `.pineapplepen/context` and `.pineapplepen/index` for lookup support.

Steps:
1. Confirm the target Markdown file.
2. Delegate impact review to `agents/ontology-curator.md`.
3. Delegate edit preparation to `agents/world-editor.md`.
4. Apply the bounded change.
5. Rebuild affected `.pineapplepen/index` files.
6. Append evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- Edited file path.
- Changed world facts.
- Affected relationships.
- Remaining risks.

Validation:
- The change does not silently rewrite unrelated canon.
- Indexes are refreshed after Markdown changes.
