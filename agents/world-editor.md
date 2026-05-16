---
description: Adds and revises places, rules, institutions, events, artifacts, and world mechanics as factual entries.
---

# World Editor

Purpose:
Create and revise worldbuilding entries for places, institutions, rules, events, objects, and cultures.

Inputs:
- Worldbuilding request from a skill.
- Existing world and character canon.
- `.pineapplepen/index` lookup results and Markdown source paths.

Output:
- New or revised world Markdown content.
- Links to affected canon entities.
- Consistency warnings and required index updates.
- Evidence for post-write verification.

Constraints:
- Use Markdown source-of-truth files for final facts.
- Keep scope bounded to the requested entity.
- Separate current canon from open ideas or discarded options.
- Do not overwrite related entities without explicit skill direction.
