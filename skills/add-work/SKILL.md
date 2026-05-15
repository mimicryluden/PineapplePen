---
name: add-work
description: Use when creating a new PineapplePen work vault through the six-stage concept pipeline.
---

# Add Work

Use when the user wants to create a new PineapplePen fiction work through Codex or Claude.

## Required Agents
- `concept-interviewer`

Rules:
- `rules/work-creation-pipeline-policy.md`
- `rules/factual-sentence-policy.md`
- `rules/agent-orchestration-policy.md`

Inputs:
- Initial idea, genre, mood, constraints, or keywords.
- Optional title and platform preference.

Context:
- Read `.pineapplepen/project.json` if a work already exists.
- Read `.pineapplepen/creation-state.json` when resuming.
- Load `.pineapplepen/context` summaries when present.

Steps:
1. Delegate interviewing to `agents/concept-interviewer.md`.
2. Run the full pipeline in order: keywords -> concept -> premise -> logline -> short synopsis -> synopsis.
3. For each stage, ask focused questions, produce candidate artifacts, and request explicit confirmation.
4. Save confirmed stage outputs as saved artifacts in the work vault.
5. Update `.pineapplepen/creation-state.json` after each confirmation.
6. Store session evidence in `.pineapplepen/sessions`.
7. Append completion evidence to `.pineapplepen/skill-runs.jsonl`.
8. Refresh `.pineapplepen/context` after synopsis confirmation.

Output:
- Work id and title.
- Confirmed artifacts for every stage.
- Paths written.
- Remaining open questions.

Validation:
- Do not skip stages.
- Do not treat an unconfirmed candidate as a saved artifact.
- Stop if a required artifact cannot be saved.
