---
name: add-character
description: Use when adding a confirmed character entry to the active work vault.
---

# Add Character

Use when the user wants to add a canon character entry.

## Required Agents
- `character-editor`

Rules:
- `rules/factual-sentence-policy.md`
- `rules/ontology-ssot-policy.md`
- `rules/character-world-entry-policy.md`

Inputs:
- Character name or role.
- Confirmed facts, relationships, constraints, and current status.

Context:
- Read `.pineapplepen/project.json`.
- Load `.pineapplepen/context` and relevant Markdown canon.
- Use `.pineapplepen/index` for lookup only; confirm facts against Markdown.

Steps:
1. Delegate canon shaping to `agents/ontology-curator.md`.
2. Delegate entry drafting to `agents/character-editor.md`.
3. Write the character Markdown entry with stable frontmatter.
4. Rebuild affected `.pineapplepen/index` files.
5. Append evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- Character entry path.
- Added relationships.
- Validation notes.

Validation:
- Entry uses affirmative factual sentences.
- No duplicate or contradictory character id remains unresolved.
