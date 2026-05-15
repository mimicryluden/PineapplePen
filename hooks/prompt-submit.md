# Prompt Submit Hook

Event:
The user submits a prompt in Codex or Claude.

Responsibility:
- Detect PineapplePen intents such as adding work, editing canon, learning style, drafting, or reviewing.
- Route the user to the relevant skill surface.
- Attach applicable rules and `.pineapplepen/context` summaries.
- Preserve user text as evidence when a skill starts.

Required evidence:
- Detected intent and selected skill.
- Rules attached.
- Context paths loaded.
- Skill-run start record planned for `.pineapplepen/skill-runs.jsonl`.
