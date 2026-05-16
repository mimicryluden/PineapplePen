# Stop Verification Hook

Event:
A PineapplePen skill is about to report completion.

Responsibility:
- Confirm expected files were written.
- Confirm `.pineapplepen/creation-state.json` changed when the work creation pipeline advanced.
- Confirm `.pineapplepen/index` was rebuilt after source-of-truth Markdown writes.
- Confirm `.pineapplepen/skill-runs.jsonl` contains completion evidence.
- Confirm `.pineapplepen/sessions` contains session evidence when the skill used interview or review agents.

Required evidence:
- Skill name and status.
- Expected output paths.
- Validation checks performed.
- Missing evidence or unresolved risks.
