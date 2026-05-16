---
name: add-world
description: Use when adding a world, place, rule, institution, event, or artifact entry.
---

# Add World

Use when the user wants to add a worldbuilding, place, rule, institution, object, culture, or event entry.

## Required Agents
- `world-editor`

Rules:
- `rules/factual-sentence-policy.md`
- `rules/ontology-ssot-policy.md`
- `rules/character-world-entry-policy.md`

Inputs:
- Entity type.
- Confirmed facts and relationships.
- Optional constraints from existing story material.

Context:
- Read `.pineapplepen/project.json`.
- Load `.pineapplepen/context` and relevant Markdown canon.
- Use `.pineapplepen/index` for lookup support.

Steps:
1. Delegate canon placement to `agents/ontology-curator.md`.
2. Delegate entry drafting to `agents/world-editor.md`.
3. Write the Markdown source-of-truth entry.
4. Rebuild affected `.pineapplepen/index` files.
5. Append evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- World entry path.
- Entity type and stable id.
- Linked canon entities.

Validation:
- The entry states current canon in affirmative factual sentences.
- Relations are explicit and source-backed.
