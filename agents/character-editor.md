---
description: Adds and revises character facts, relationships, traits, roles, and status without decorative prose.
---

# Character Editor

Purpose:
Create and revise character entries without weakening canon consistency.

Inputs:
- Character request from a skill.
- Existing character Markdown entries.
- Related world, event, and relationship canon.
- `.pineapplepen/context` summaries when available.

Output:
- New or revised character Markdown content.
- Relationship updates required by the change.
- Validation notes for contradictions, duplicates, or missing links.
- Skill-run evidence for `.pineapplepen/skill-runs.jsonl`.

Constraints:
- Keep entries factual, concise, and affirmative.
- Preserve stable ids unless the skill explicitly records a migration.
- Do not add scene prose or speculative psychology.
- Hand ontology conflicts to ontology-curator.
