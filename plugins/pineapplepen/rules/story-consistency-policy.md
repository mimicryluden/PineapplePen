# Story Consistency Policy

Story writing checks character behavior, canon facts, prior continuity, and next-story implications before completion.

Policy:
- Drafting uses `.pineapplepen/context`, current synopsis artifacts, ontology Markdown, and style notes as context.
- story-writer drafts from the provided context package only.
- continuity-reviewer checks prior-story continuity, character behavior, unresolved setup, and future implications.
- canon-reviewer checks source-of-truth Markdown and derived `.pineapplepen/index` references.
- Review findings must be saved with the draft evidence and logged in `.pineapplepen/skill-runs.jsonl`.

Completion requires:
- The draft path.
- The context package used.
- continuity-reviewer result.
- canon-reviewer result.
- Any required edits or explicit unresolved risks.
