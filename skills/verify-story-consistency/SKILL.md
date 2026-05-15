---
name: verify-story-consistency
description: Use when checking a story unit against canon, prior story, and planned next story.
---

# Verify Story Consistency

Use when the user wants an existing draft checked against continuity and canon.

## Required Agents
- `continuity-reviewer`
- `canon-reviewer`

Rules:
- `rules/story-consistency-policy.md`
- `rules/ontology-ssot-policy.md`
- `rules/agent-orchestration-policy.md`

Inputs:
- Draft path or draft text.
- Optional focus area such as character, canon, prior story, or future setup.

Context:
- Read `.pineapplepen/project.json`.
- Load `.pineapplepen/context`, relevant Markdown canon, and prior story summaries.
- Use `.pineapplepen/index` for discovery, then verify against Markdown sources.

Steps:
1. Delegate continuity review to `agents/continuity-reviewer.md`.
2. Delegate canon review to `agents/canon-reviewer.md`.
3. Merge findings without hiding disagreements.
4. Save review evidence in `.pineapplepen/sessions`.
5. Append evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- Pass or fail result.
- Continuity findings.
- Canon findings.
- Required corrections and unresolved risks.

Validation:
- Findings cite draft locations and source Markdown paths.
- Review evidence is saved before completion.
