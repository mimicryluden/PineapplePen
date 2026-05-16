# Post Write Hook

Event:
A PineapplePen skill or agent writes Markdown canon, style notes, draft files, or metadata.

Responsibility:
- Identify affected source-of-truth Markdown files.
- Rebuild graph, search, and backlink artifacts in `.pineapplepen/index`.
- Refresh `.pineapplepen/context` when canon, synopsis, style, or draft summaries change.
- Preserve write evidence for stop-time verification.

Required evidence:
- Written paths.
- Rebuilt index paths.
- Refreshed context paths.
- Any skipped rebuild reason.
