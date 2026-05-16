---
name: learn-style
description: Use when extracting style or persona guidance from supplied prose samples.
---

# Learn Style

Use when the user supplies reference prose and wants PineapplePen to learn drafting constraints.

## Required Agents
- `style-analyst`

Rules:
- `rules/style-learning-policy.md`
- `rules/agent-orchestration-policy.md`

Inputs:
- Reference prose, file path, or pasted excerpt.
- Optional target persona or series constraint.

Context:
- Read `.pineapplepen/project.json`.
- Load existing style notes and `.pineapplepen/context`.

Steps:
1. Delegate analysis to `agents/style-analyst.md`.
2. Extract observable traits, rhythm, diction, persona boundaries, and forbidden habits.
3. Save or update style notes in the work vault.
4. Refresh `.pineapplepen/context`.
5. Append evidence to `.pineapplepen/skill-runs.jsonl`.

Output:
- Style note path.
- Extracted traits.
- Forbidden habits.
- Evidence references.

Validation:
- Style notes cite supplied material.
- Style constraints do not create or override canon facts.
