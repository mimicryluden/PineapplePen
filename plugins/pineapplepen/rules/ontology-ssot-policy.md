# Ontology SSOT Policy

PineapplePen stores confirmed canon in Markdown source of truth files and treats indexes as rebuildable artifacts.

Policy:
- Confirmed canon lives in work vault Markdown files.
- `.pineapplepen/project.json` identifies the active work, schema version, platforms, and index version.
- `.pineapplepen/context` contains compact summaries for Codex and Claude sessions; it is derived from canon and current skill state.
- `.pineapplepen/index` contains graph, search, and backlink indexes; rebuild it from Markdown when canon changes.
- Do not treat index data as stronger evidence than the Markdown file that produced it.
- Every agent must cite the Markdown entry path used for a canon decision.
