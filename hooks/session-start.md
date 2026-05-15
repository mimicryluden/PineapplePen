# Session Start Hook

Event:
Codex or Claude starts a PineapplePen session in or near a work vault.

Responsibility:
- Detect the active work from `.pineapplepen/project.json`.
- Load concise project summaries from `.pineapplepen/context`.
- Surface active creation state from `.pineapplepen/creation-state.json` when present.
- Prepare agents and skills with the current work id, platform, and source-of-truth policy.

Required evidence:
- Active work id or explicit no-work result.
- Context files loaded.
- Session evidence path under `.pineapplepen/sessions`.
- Any missing required metadata.
