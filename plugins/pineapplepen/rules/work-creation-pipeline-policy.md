# Work Creation Pipeline Policy

The work creation pipeline advances only after the current stage has a confirmed artifact.

Stages:
1. keywords
2. concept
3. premise
4. logline
5. short synopsis
6. synopsis

Policy:
- The concept-interviewer asks focused questions and proposes candidates for one stage at a time.
- The user or supervising agent confirms the selected artifact before the next stage begins.
- Confirmed artifacts are saved in the work vault and reflected in `.pineapplepen/creation-state.json`.
- Session notes for the pipeline belong in `.pineapplepen/sessions`.
- Completion evidence is appended to `.pineapplepen/skill-runs.jsonl`.
- Later stages may refine earlier wording only by recording a superseding confirmed artifact.
