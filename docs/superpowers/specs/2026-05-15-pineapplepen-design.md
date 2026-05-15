# PineapplePen Design Spec

## Purpose

PineapplePen is an Agent-first writing system for AI-assisted fiction projects. It runs on Codex and Claude through plugin-style skills, rules, agents, and hooks. It does not expose an independent user-facing CLI.

Each work owns an isolated Obsidian vault under `projects/<work-id>/`. The vault stores the canon, planning artifacts, style references, and story drafts as Markdown. PineapplePen skills operate on that vault and maintain lightweight derived indexes for graph traversal, search, backlinks, and consistency checks.

## Reference Influence

PineapplePen adopts the reference repositories as design patterns, not as direct dependencies.

- Superpowers contributes the skill-first operating model. A skill is a compact agent behavior contract with trigger conditions, mandatory steps, and verification rules.
- oh-my-codex contributes the orchestration shape. Runtime state, hooks, role surfaces, project-local context, and durable logs live beside the project.
- Graphify contributes the graph architecture idea. Markdown files are indexed into nodes and relationships with provenance, but PineapplePen keeps this lightweight because the corpus is text-native fiction material.

## Product Scope

The full product has three major capability groups.

1. Work creation pipeline.
   The system guides the writer through `keywords -> concept -> premise -> logline -> short synopsis -> synopsis`. Each stage uses structured questions, elimination, suggestions, and explicit confirmation. Each stage writes a durable artifact into the work vault.

2. Ontology and SSOT management.
   The system manages characters, worldbuilding, places, rules, events, style material, and their relationships as concise canonical Markdown documents. Markdown is the source of truth. Derived indexes are rebuilt from Markdown.

3. Story writing orchestration.
   The system turns a short base plot into story draft work by dispatching a writing agent with the required context. Review agents then check character consistency, canon consistency, previous-story continuity, and next-story implications.

The MVP includes groups 1 and 2. Group 3 is included in the design as an interface and extension path, but its full draft orchestration is implemented after the MVP.

## Non-Goals

- PineapplePen does not provide a standalone user-facing CLI.
- PineapplePen does not require a heavy vector database or Graphify-style full semantic extraction pipeline.
- PineapplePen does not treat generated JSON indexes as canonical truth.
- PineapplePen does not make Obsidian the execution runtime. Obsidian is the editing and reading environment.
- PineapplePen does not write canon documents in hedged, comparative, or negative prose.

## Architecture

PineapplePen is a plugin-shaped repository with five core surfaces.

```text
PineapplePen/
  .codex-plugin/
  .claude-plugin/
  rules/
  agents/
  skills/
  hooks/
  runtime/
  templates/vault/
  docs/
```

`rules/` contains global writing and operating policies. Every skill and agent follows these policies.

`agents/` contains role prompts for bounded work. Agents write, curate, review, and verify specific slices of the fiction project.

`skills/` contains user-facing workflow entrypoints. A skill selects rules, loads project context, invokes agents, writes vault artifacts, updates state, and verifies the result.

`hooks/` contains platform adapters for Codex and Claude. Hooks inject project context, detect relevant skill routes, update derived indexes after writes, and enforce stop-time verification.

`runtime/` contains shared TypeScript modules used by skills and hooks. Runtime modules are internal plugin code, not a standalone CLI.

## Work Vault Template

Creating a work creates an isolated Obsidian vault.

```text
projects/<work-id>/
  AGENTS.md
  CLAUDE.md
  CODEX.md
  .obsidian/
  .pineapplepen/
    project.json
    creation-state.json
    skill-runs.jsonl
    context/
      work-brief.md
      canon-summary.md
      style-summary.md
      active-stage.md
    state/
      creation-pipeline.json
      active-skill.json
      last-validation.json
    index/
      graph.json
      search.json
      backlinks.json
    sessions/
  00_project/
    01_keywords.md
    02_concept.md
    03_premise.md
    04_logline.md
    05_short-synopsis.md
    06_synopsis.md
  10_ontology/
    characters/
    world/
    places/
    events/
    rules/
    relations.md
  20_style/
    voice.md
    persona.md
    references/
  30_story/
    arcs/
    chapters/
    scenes/
    drafts/
```

`AGENTS.md`, `CLAUDE.md`, and `CODEX.md` are generated per work. They inject the work-specific operating contract into Codex and Claude sessions. These files stay short and reference `.pineapplepen/context/*.md` for longer summaries.

`.pineapplepen/project.json` records the work id, title, schema version, active stage, enabled platforms, local skill overrides, and index version.

`.pineapplepen/creation-state.json` stores the creation pipeline state.

`.pineapplepen/skill-runs.jsonl` records every skill run with timestamp, platform, agent role, input summary, changed paths, validation status, and follow-up action.

`.pineapplepen/context/` stores compact context summaries consumed by agents at session start and skill start.

`.pineapplepen/state/` stores active skill and validation state.

`.pineapplepen/index/` stores derived graph, search, and backlink indexes.

`.pineapplepen/sessions/` stores session-level evidence and working notes.

## Source of Truth

Markdown files in the vault are the source of truth.

Derived indexes are rebuildable. If `graph.json`, `search.json`, or `backlinks.json` is deleted or corrupted, PineapplePen rebuilds it from Markdown frontmatter, headings, wikilinks, tags, and explicit relation blocks.

Canonical documents use frontmatter for structured identity and relationships, then concise body text for human-readable canon.

Example character document:

```md
---
id: char-arin
type: character
name: Arin
status: confirmed
tags: [character, protagonist]
relations:
  - target: place-north-gate
    relation: guards
    status: confirmed
---

# Arin

Arin guards the North Gate.
Arin values public duty over private safety.
Arin hides fear through precise speech.
```

The body uses affirmative canon statements. It avoids negative definitions, comparative framing, and decorative prose.

## Rules

Initial rules:

- `rules/factual-sentence-policy.md`
  Documents state what is true. They use affirmative declarative sentences.

- `rules/ontology-ssot-policy.md`
  Canon lives in Markdown under the vault. Index files are derived artifacts.

- `rules/character-world-entry-policy.md`
  Character and world entries keep only core setting facts. They remove embellishment, scene prose, and redundant modifiers.

- `rules/work-creation-pipeline-policy.md`
  The work creation pipeline advances only after the current stage has a confirmed artifact.

- `rules/style-learning-policy.md`
  Style learning records observable prose traits, persona constraints, rhythm, diction, and forbidden habits.

- `rules/story-consistency-policy.md`
  Story writing checks character behavior, canon facts, prior continuity, and next-story implications before completion.

- `rules/agent-orchestration-policy.md`
  Writing and review are separated. A writing agent drafts from injected context. Review agents verify against canon and continuity.

## Agents

Initial agents:

- `concept-interviewer`
  Guides the work creation pipeline through structured questions, options, elimination, and confirmation.

- `ontology-curator`
  Converts confirmed material into concise canon documents and relationship records.

- `character-editor`
  Adds or edits character entries while preserving core facts and removing ornamental prose.

- `world-editor`
  Adds or edits worldbuilding entries, places, rules, institutions, and event facts.

- `style-analyst`
  Reads style references and produces reusable style/persona summaries.

- `story-writer`
  Writes story drafts from selected context. This agent does not self-approve its draft.

- `continuity-reviewer`
  Checks draft consistency against previous story material and known sequence constraints.

- `canon-reviewer`
  Checks draft consistency against ontology documents and flags unsupported claims.

## Skills

Initial skills:

- `add-work`
  Creates a work vault and runs the creation pipeline from keywords through synopsis.

- `add-character`
  Adds a character entry and updates graph/search/backlink indexes.

- `edit-character`
  Changes a character entry with canon-preserving validation.

- `add-world`
  Adds worldbuilding, place, rule, institution, or event entries.

- `edit-world`
  Changes worldbuilding entries with relation validation.

- `learn-style`
  Extracts voice and persona traits from reference text into `20_style/`.

- `write-story`
  Accepts a base plot and prepares the context package for story drafting. MVP creates the interface and state shape; full writing orchestration is post-MVP.

- `verify-story-consistency`
  Runs review agents over a draft. MVP defines the review contract; post-MVP implements the full draft loop.

Each skill declares required rules, input shape, loaded context files, write paths, validation steps, and log format.

## Hooks

Initial hooks:

- `session-start`
  Detects the active work vault, reads `AGENTS.md` or `CLAUDE.md`, and injects concise context from `.pineapplepen/context/`.

- `prompt-submit`
  Detects PineapplePen intents and routes the user to the relevant skill surface.

- `post-write`
  Rebuilds affected indexes after Markdown writes.

- `stop-verification`
  Checks that a skill run wrote expected files, updated state, and produced validation evidence before reporting completion.

Hooks are platform-specific adapters. The shared behavior lives in `runtime/`.

## Runtime Modules

Initial TypeScript modules:

- `runtime/vault-ops.ts`
  Creates vaults from templates, reads and writes Markdown, validates paths, and resolves work roots.

- `runtime/frontmatter.ts`
  Parses and serializes Markdown frontmatter with stable formatting.

- `runtime/question-pipeline.ts`
  Manages work creation stages, questions, candidate options, decisions, and confirmed artifacts.

- `runtime/ontology-index.ts`
  Builds graph, search, and backlink indexes from Markdown.

- `runtime/skill-state.ts`
  Reads and writes `.pineapplepen/creation-state.json` and appends `.pineapplepen/skill-runs.jsonl`.

- `runtime/project-context.ts`
  Builds compact context summaries for Codex and Claude.

- `runtime/platform-adapters/codex.ts`
  Maps PineapplePen skills, rules, and agents into Codex plugin surfaces.

- `runtime/platform-adapters/claude.ts`
  Maps PineapplePen skills, rules, and agents into Claude skill surfaces.

## Work Creation Pipeline

The `add-work` skill creates a new vault and runs this sequence:

1. Keywords
2. Concept
3. Premise
4. Logline
5. Short synopsis
6. Synopsis

Each stage follows the same loop.

1. Load previous confirmed stages.
2. Ask one focused question.
3. Produce structured options.
4. Apply elimination when options conflict with confirmed material.
5. Ask for confirmation or revision.
6. Save the confirmed artifact.
7. Update `creation-pipeline.json`.
8. Rebuild indexes and context summaries.

The pipeline keeps draft candidates in state and writes only confirmed stage artifacts to `00_project/`.

## Ontology Model

Core node types:

- `work`
- `character`
- `world`
- `place`
- `event`
- `rule`
- `institution`
- `artifact`
- `style`
- `story-unit`

Core relation fields:

- `source`
- `target`
- `relation`
- `status`
- `evidence`
- `source_file`
- `updated_at`

Relation status values:

- `confirmed`
- `inferred`
- `needs-review`

`confirmed` means the relationship is explicitly accepted as canon. `inferred` means an agent derived it from accepted context. `needs-review` means it is useful but not yet canon.

## Graph and Search Index

`graph.json` stores nodes and relationships for traversal. It is small and text-native.

```json
{
  "schema_version": 1,
  "nodes": [
    {
      "id": "char-arin",
      "type": "character",
      "label": "Arin",
      "source_file": "10_ontology/characters/arin.md",
      "tags": ["character", "protagonist"]
    }
  ],
  "edges": [
    {
      "source": "char-arin",
      "target": "place-north-gate",
      "relation": "guards",
      "status": "confirmed",
      "source_file": "10_ontology/characters/arin.md"
    }
  ]
}
```

`search.json` stores title, headings, tags, aliases, and short text snippets for agent-side retrieval.

`backlinks.json` stores wikilink and relation backreferences.

## Writing Policy

Canon documents use concise, affirmative, setting-focused prose.

Preferred:

```text
Arin guards the North Gate.
Arin values public duty over private safety.
```

Rejected:

```text
Arin is not a coward.
Arin is different from ordinary guards.
Arin, with a tragic and beautiful sense of duty, stands as if carved by fate.
```

The work creation pipeline can keep more expressive summaries in synopsis files. Character and world entries remain minimal and factual.

## Story Orchestration Design

Post-MVP story writing uses separated agents.

1. The user provides a short base plot.
2. `write-story` builds a context package from synopsis, ontology, style, prior story units, and requested target.
3. `story-writer` drafts the story.
4. `canon-reviewer` checks ontology consistency.
5. `continuity-reviewer` checks previous and next story consistency.
6. The skill writes a review report and either accepts the draft or returns required revisions.

The story writer does not decide final consistency. Review agents own verification.

## Platform Integration

Codex integration provides:

- `.codex-plugin/plugin.json`
- Codex-readable skills
- Codex hook configuration
- generated `AGENTS.md` in each work vault

Claude integration provides:

- `.claude-plugin/` metadata when applicable
- Claude-readable skills
- Claude hook configuration
- generated `CLAUDE.md` in each work vault

`CODEX.md` is generated as a compact supplemental work context when useful. `AGENTS.md` remains the primary Codex operating contract.

## Local Skill Overrides

PineapplePen ships default skills, rules, and agents. A work vault may override selected behavior under `.pineapplepen/overrides/`.

```text
.pineapplepen/overrides/
  rules/
  agents/
  skills/
```

Overrides are work-local. They do not affect other works.

## Validation

MVP validation checks:

- A generated work vault contains all required context files and directories.
- `AGENTS.md`, `CLAUDE.md`, and `CODEX.md` reference the correct work id and context paths.
- Creation pipeline stages advance in order.
- Confirmed stage artifacts exist before the next stage is marked active.
- Character and world entries follow required frontmatter schema.
- Canon body text avoids negative and comparative constructions according to the rule checker.
- Graph, search, and backlink indexes rebuild from Markdown.
- Skill runs append to `.pineapplepen/skill-runs.jsonl`.

## Test Strategy

Tests focus on runtime modules and template outputs.

- Unit tests for frontmatter parsing and stable Markdown writes.
- Unit tests for path safety inside a work vault.
- Unit tests for creation pipeline state transitions.
- Unit tests for ontology indexing from Markdown fixtures.
- Unit tests for rule checks on canon prose.
- Snapshot tests for generated `AGENTS.md`, `CLAUDE.md`, and `CODEX.md`.
- Integration tests that create a temporary work vault, run the `add-work` flow with scripted answers, and verify generated artifacts.

## Implementation Plan Focus

The first implementation plan covers:

1. Repository scaffold for plugin-style skills, rules, agents, hooks, runtime, and templates.
2. Work vault template with project-local context files.
3. Runtime support for Markdown, frontmatter, state, and indexes.
4. `add-work` skill and creation pipeline.
5. Basic ontology entry creation for characters and worldbuilding.
6. Validation and tests for the MVP.

Story writing orchestration is documented in this spec and receives interface stubs only during the MVP implementation.

## Completion Criteria

The MVP is complete when a Codex or Claude agent can create a new work vault, guide the writer through the work creation pipeline, save confirmed artifacts, add or edit core ontology entries, regenerate indexes, and preserve work-specific context through generated platform files.
