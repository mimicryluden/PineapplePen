---
name: write-story
description: Use when drafting a story unit from a short plot and injected canon context.
---

# Write Story

Use when the user provides a base plot or scene brief and wants a story draft prepared through PineapplePen.

## Required Agents
- `story-writer`
- `continuity-reviewer`
- `canon-reviewer`

Rules:
- `rules/story-consistency-policy.md`
- `rules/agent-orchestration-policy.md`
- `rules/ontology-ssot-policy.md`

Inputs:
- Base plot or scene brief.
- Target work id and optional length or style constraints.

Context:
- Read `.pineapplepen/project.json`.
- Load `.pineapplepen/context`, current synopsis artifacts, style notes, and relevant Markdown canon.
- Use `.pineapplepen/index` only to find source Markdown quickly.

Steps:
1. Build a context package from source-of-truth canon, style notes, and synopsis artifacts.
2. Delegate drafting to `agents/story-writer.md`.
3. Save the draft and context package evidence.
4. Delegate continuity review to `agents/continuity-reviewer.md`.
5. Delegate canon review to `agents/canon-reviewer.md`.
6. Apply required fixes only when review findings are concrete and source-backed.
7. Save review evidence in `.pineapplepen/sessions`.
8. Append final evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- Draft path.
- Context package summary.
- continuity-reviewer result.
- canon-reviewer result.
- Required follow-up edits or unresolved risks.

Validation:
- story-writer drafts; reviewer agents review.
- The draft is not approved by its drafting agent.
- Completion requires both reviewer results.
