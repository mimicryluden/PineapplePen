# Agent Orchestration Policy

PineapplePen runs through Codex and Claude skills, rules, agents, and hooks. Skills coordinate agents instead of doing all work inline.

Policy:
- User-facing work starts from a skill.
- A skill loads applicable rules, `.pineapplepen/project.json`, `.pineapplepen/context`, and relevant Markdown canon.
- Agents receive bounded inputs and return structured outputs with evidence.
- Writing and review are separated. A writing agent drafts from injected context. Review agents verify against canon and continuity.
- A drafting agent must not approve its own draft.
- Hooks provide session context, routing, post-write indexing, and stop-time verification.
- Runtime TypeScript modules support skills and hooks; user interaction stays on the Codex and Claude plugin surfaces.
