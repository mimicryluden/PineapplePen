# PineapplePen MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the PineapplePen MVP as a Codex/Claude plugin-style writing system with work vault templates, project-local context, Markdown SSOT, creation pipeline state, ontology entries, and lightweight indexes.

**Architecture:** PineapplePen exposes rules, agents, skills, hooks, and templates as plugin assets. Shared TypeScript modules under `runtime/` provide reusable file, frontmatter, pipeline, validation, indexing, and context generation behavior for skills and hooks. There is no standalone user-facing CLI; tests call runtime modules directly.

**Tech Stack:** TypeScript, Node.js 20+, `node:test`, `tsx`, `typescript`, Markdown files, JSON state files.

---

## Scope Boundary

This plan implements the MVP from `docs/superpowers/specs/2026-05-15-pineapplepen-design.md`.

Included:

- Repository scaffold for plugin assets.
- Work vault template.
- Per-work `AGENTS.md`, `CLAUDE.md`, and `CODEX.md`.
- Markdown frontmatter runtime.
- Safe vault file operations.
- Creation pipeline through `keywords -> concept -> premise -> logline -> short synopsis -> synopsis`.
- Character and world ontology Markdown entries.
- Lightweight graph, search, and backlink indexes.
- Skill run logging.
- Rules, agents, skill documents, and hook documents.
- Tests for runtime behavior and template output.

Excluded from MVP:

- Standalone user-facing CLI.
- Heavy semantic graph extraction.
- Full story drafting loop. The plan creates only interface documents and validation shape for story orchestration.

## File Structure

- Create `package.json`: package metadata and scripts for build and test.
- Create `tsconfig.json`: strict TypeScript config for runtime and tests.
- Create `.gitignore`: generated outputs and dependencies.
- Create `runtime/types.ts`: shared types for vaults, pipeline stages, ontology nodes, relations, indexes, and skill logs.
- Create `runtime/frontmatter.ts`: parse and serialize Markdown frontmatter.
- Create `runtime/path-safety.ts`: ensure all writes stay inside a work vault.
- Create `runtime/vault-ops.ts`: create work vaults from templates and write generated context files.
- Create `runtime/question-pipeline.ts`: state machine for the creation pipeline.
- Create `runtime/ontology.ts`: create character and world Markdown documents from structured inputs.
- Create `runtime/ontology-index.ts`: rebuild `graph.json`, `search.json`, and `backlinks.json` from Markdown.
- Create `runtime/rule-checks.ts`: enforce concise affirmative canon prose checks.
- Create `runtime/skill-state.ts`: read and write `.pineapplepen/state` and append skill logs.
- Create `runtime/project-context.ts`: generate compact work context summaries.
- Create `runtime/platform-adapters/codex.ts`: generate Codex-facing asset references and work `AGENTS.md` content.
- Create `runtime/platform-adapters/claude.ts`: generate Claude-facing asset references and work `CLAUDE.md` content.
- Create `rules/*.md`: global writing and orchestration rules.
- Create `agents/*.md`: role prompts.
- Create `skills/*/SKILL.md`: user-facing workflow documents.
- Create `hooks/*.md`: hook behavior contracts.
- Create `.codex-plugin/plugin.json`: Codex plugin manifest.
- Create `.claude-plugin/plugin.json`: Claude plugin manifest compatible with local packaging.
- Create `templates/vault/**`: work vault seed files.
- Create `tests/*.test.ts`: node:test test files.

---

### Task 1: Project Tooling Scaffold

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `.gitignore`

- [ ] **Step 1: Write the tooling files**

Create `package.json`:

```json
{
  "name": "pineapplepen",
  "version": "0.1.0",
  "description": "Agent-first fiction writing skills for Codex and Claude",
  "type": "module",
  "private": true,
  "scripts": {
    "build": "tsc --noEmit",
    "test": "node --import tsx --test tests/*.test.ts",
    "verify": "npm run build && npm test"
  },
  "devDependencies": {
    "@types/node": "^25.0.0",
    "tsx": "^4.20.6",
    "typescript": "^6.0.3"
  },
  "engines": {
    "node": ">=20"
  }
}
```

Create `tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "exactOptionalPropertyTypes": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "types": ["node"]
  },
  "include": ["runtime/**/*.ts", "tests/**/*.ts"]
}
```

Create `.gitignore`:

```gitignore
node_modules/
dist/
coverage/
projects/
*.tsbuildinfo
.DS_Store
```

- [ ] **Step 2: Install dependencies**

Run:

```powershell
npm install
```

Expected: `package-lock.json` is created and npm reports no failed install.

- [ ] **Step 3: Run empty verification**

Run:

```powershell
npm run verify
```

Expected: build succeeds, test runner reports no tests or zero failures.

- [ ] **Step 4: Commit**

Run:

```powershell
git add package.json package-lock.json tsconfig.json .gitignore
git commit -m "Prepare TypeScript runtime foundation" -m "Constraint: PineapplePen runtime is plugin-internal and has no standalone user-facing CLI." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Keep package scripts focused on build and tests for runtime modules." -m "Tested: npm run verify" -m "Not-tested: No runtime behavior exists yet."
```

Expected: commit succeeds.

---

### Task 2: Shared Types and Markdown Frontmatter

**Files:**
- Create: `runtime/types.ts`
- Create: `runtime/frontmatter.ts`
- Test: `tests/frontmatter.test.ts`

- [ ] **Step 1: Write the failing tests**

Create `tests/frontmatter.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkdown, serializeMarkdown } from "../runtime/frontmatter.js";

test("parses frontmatter and body", () => {
  const doc = parseMarkdown(`---
id: char-arin
type: character
name: Arin
tags: [character, protagonist]
relations:
  - target: place-north-gate
    relation: guards
    status: confirmed
---

# Arin

Arin guards the North Gate.
`);

  assert.equal(doc.frontmatter.id, "char-arin");
  assert.equal(doc.frontmatter.type, "character");
  assert.deepEqual(doc.frontmatter.tags, ["character", "protagonist"]);
  assert.deepEqual(doc.frontmatter.relations, [
    { target: "place-north-gate", relation: "guards", status: "confirmed" },
  ]);
  assert.match(doc.body, /Arin guards/);
});

test("serializes frontmatter with stable ordering", () => {
  const markdown = serializeMarkdown(
    {
      type: "character",
      id: "char-arin",
      name: "Arin",
      status: "confirmed",
      tags: ["character"],
    },
    "# Arin\n\nArin guards the North Gate.\n",
  );

  assert.equal(markdown, `---
id: char-arin
type: character
name: Arin
status: confirmed
tags: [character]
---

# Arin

Arin guards the North Gate.
`);
});

test("parses Markdown without frontmatter", () => {
  const doc = parseMarkdown("# Plain\n\nBody\n");
  assert.deepEqual(doc.frontmatter, {});
  assert.equal(doc.body, "# Plain\n\nBody\n");
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/frontmatter.test.ts
```

Expected: FAIL with a module resolution error for `runtime/frontmatter.ts`.

- [ ] **Step 3: Implement shared types**

Create `runtime/types.ts`:

```ts
export type PipelineStageId =
  | "keywords"
  | "concept"
  | "premise"
  | "logline"
  | "short-synopsis"
  | "synopsis";

export type RelationStatus = "confirmed" | "inferred" | "needs-review";

export type OntologyNodeType =
  | "work"
  | "character"
  | "world"
  | "place"
  | "event"
  | "rule"
  | "institution"
  | "artifact"
  | "style"
  | "story-unit";

export interface FrontmatterValueObject {
  [key: string]: FrontmatterValue;
}

export type FrontmatterValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | FrontmatterValueObject
  | FrontmatterValueObject[];

export type Frontmatter = Record<string, FrontmatterValue>;

export interface MarkdownDocument {
  frontmatter: Frontmatter;
  body: string;
}

export interface RelationRecord {
  source?: string;
  target: string;
  relation: string;
  status: RelationStatus;
  evidence?: string;
  source_file?: string;
  updated_at?: string;
}

export interface GraphNode {
  id: string;
  type: OntologyNodeType | string;
  label: string;
  source_file: string;
  tags: string[];
}

export interface GraphEdge {
  source: string;
  target: string;
  relation: string;
  status: RelationStatus;
  source_file: string;
  evidence?: string;
}

export interface GraphIndex {
  schema_version: 1;
  nodes: GraphNode[];
  edges: GraphEdge[];
}
```

- [ ] **Step 4: Implement frontmatter parsing and serialization**

Create `runtime/frontmatter.ts`:

```ts
import type { Frontmatter, FrontmatterValueObject, MarkdownDocument } from "./types.js";

const FRONTMATTER_RE = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/;
const KEY_ORDER = ["id", "type", "name", "title", "status", "tags", "relations"];

export function parseMarkdown(markdown: string): MarkdownDocument {
  const match = FRONTMATTER_RE.exec(markdown);
  if (!match) return { frontmatter: {}, body: markdown };
  return {
    frontmatter: parseFrontmatter(match[1] ?? ""),
    body: markdown.slice(match[0].length),
  };
}

export function serializeMarkdown(frontmatter: Frontmatter, body: string): string {
  const yaml = serializeFrontmatter(frontmatter);
  const normalizedBody = body.endsWith("\n") ? body : `${body}\n`;
  return `---\n${yaml}---\n\n${normalizedBody}`;
}

export function parseFrontmatter(raw: string): Frontmatter {
  const result: Frontmatter = {};
  const lines = raw.split(/\r?\n/);

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index] ?? "";
    if (!line.trim()) continue;
    if (line.startsWith("  - ")) continue;

    const keyMatch = /^([A-Za-z0-9_-]+):(?:\s*(.*))?$/.exec(line);
    if (!keyMatch) continue;
    const key = keyMatch[1] ?? "";
    const value = keyMatch[2] ?? "";

    if (value === "") {
      const items: FrontmatterValueObject[] = [];
      while ((lines[index + 1] ?? "").startsWith("  - ")) {
        index += 1;
        const item: FrontmatterValueObject = {};
        const first = (lines[index] ?? "").replace(/^  -\s*/, "");
        parseInlineObjectProperty(first, item);
        while ((lines[index + 1] ?? "").startsWith("    ")) {
          index += 1;
          parseInlineObjectProperty((lines[index] ?? "").trim(), item);
        }
        items.push(item);
      }
      result[key] = items;
      continue;
    }

    result[key] = parseScalar(value);
  }

  return result;
}

function parseInlineObjectProperty(line: string, target: FrontmatterValueObject): void {
  const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
  if (!match) return;
  target[match[1] ?? ""] = parseScalar(match[2] ?? "");
}

function parseScalar(raw: string): string | string[] | number | boolean | null {
  const value = raw.trim();
  if (value === "null") return null;
  if (value === "true") return true;
  if (value === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  if (value.startsWith("[") && value.endsWith("]")) {
    const inner = value.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((part) => stripQuotes(part.trim()));
  }
  return stripQuotes(value);
}

function stripQuotes(value: string): string {
  if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
    return value.slice(1, -1);
  }
  return value;
}

function serializeFrontmatter(frontmatter: Frontmatter): string {
  const keys = Object.keys(frontmatter).sort((a, b) => {
    const ai = KEY_ORDER.indexOf(a);
    const bi = KEY_ORDER.indexOf(b);
    if (ai !== -1 || bi !== -1) return (ai === -1 ? 999 : ai) - (bi === -1 ? 999 : bi);
    return a.localeCompare(b);
  });

  return keys.map((key) => serializeEntry(key, frontmatter[key])).join("");
}

function serializeEntry(key: string, value: unknown): string {
  if (Array.isArray(value) && value.every((item) => typeof item === "string")) {
    return `${key}: [${value.join(", ")}]\n`;
  }
  if (Array.isArray(value) && value.every((item) => item && typeof item === "object")) {
    const lines = [`${key}:\n`];
    for (const item of value as FrontmatterValueObject[]) {
      const entries = Object.entries(item);
      const [firstKey, firstValue] = entries[0] ?? ["value", ""];
      lines.push(`  - ${firstKey}: ${formatScalar(firstValue)}\n`);
      for (const [childKey, childValue] of entries.slice(1)) {
        lines.push(`    ${childKey}: ${formatScalar(childValue)}\n`);
      }
    }
    return lines.join("");
  }
  return `${key}: ${formatScalar(value)}\n`;
}

function formatScalar(value: unknown): string {
  if (value === null) return "null";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return String(value ?? "");
}
```

- [ ] **Step 5: Run the frontmatter tests**

Run:

```powershell
node --import tsx --test tests/frontmatter.test.ts
```

Expected: PASS.

- [ ] **Step 6: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 7: Commit**

Run:

```powershell
git add runtime/types.ts runtime/frontmatter.ts tests/frontmatter.test.ts
git commit -m "Parse PineapplePen Markdown frontmatter" -m "Constraint: Markdown files are the work vault source of truth." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Keep frontmatter support intentionally small until a real schema requires more YAML features." -m "Tested: npm run verify" -m "Not-tested: Full YAML syntax is outside the MVP parser."
```

Expected: commit succeeds.

---

### Task 3: Vault Operations and Context Templates

**Files:**
- Create: `runtime/path-safety.ts`
- Create: `runtime/vault-ops.ts`
- Create: `runtime/project-context.ts`
- Create: `runtime/platform-adapters/codex.ts`
- Create: `runtime/platform-adapters/claude.ts`
- Create: `templates/vault/00_project/.gitkeep`
- Create: `templates/vault/10_ontology/characters/.gitkeep`
- Create: `templates/vault/10_ontology/world/.gitkeep`
- Create: `templates/vault/10_ontology/places/.gitkeep`
- Create: `templates/vault/10_ontology/events/.gitkeep`
- Create: `templates/vault/10_ontology/rules/.gitkeep`
- Create: `templates/vault/20_style/references/.gitkeep`
- Create: `templates/vault/30_story/arcs/.gitkeep`
- Create: `templates/vault/30_story/chapters/.gitkeep`
- Create: `templates/vault/30_story/scenes/.gitkeep`
- Create: `templates/vault/30_story/drafts/.gitkeep`
- Test: `tests/vault-ops.test.ts`

- [ ] **Step 1: Write the failing vault tests**

Create `tests/vault-ops.test.ts`:

```ts
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWorkVault } from "../runtime/vault-ops.js";

test("creates isolated work vault with platform context files", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-vault-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["codex", "claude"],
    });

    assert.equal(vault.workId, "silver-gate");
    assert.match(await readFile(join(vault.root, "AGENTS.md"), "utf8"), /Silver Gate/);
    assert.match(await readFile(join(vault.root, "CLAUDE.md"), "utf8"), /Silver Gate/);
    assert.match(await readFile(join(vault.root, "CODEX.md"), "utf8"), /Silver Gate/);
    assert.match(await readFile(join(vault.root, ".pineapplepen", "project.json"), "utf8"), /"work_id": "silver-gate"/);
    assert.match(await readFile(join(vault.root, ".pineapplepen", "context", "active-stage.md"), "utf8"), /keywords/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("rejects path traversal work ids", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-vault-"));
  try {
    await assert.rejects(
      () => createWorkVault({
        projectsRoot: join(root, "projects"),
        workId: "../escape",
        title: "Escape",
        platforms: ["codex"],
      }),
      /Invalid work id/,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/vault-ops.test.ts
```

Expected: FAIL with a module resolution error for `runtime/vault-ops.ts`.

- [ ] **Step 3: Implement path safety**

Create `runtime/path-safety.ts`:

```ts
import { resolve, relative } from "node:path";

export function assertSafeSegment(value: string, label: string): string {
  if (!/^[a-z0-9][a-z0-9-]*$/.test(value)) {
    throw new Error(`Invalid ${label}: ${value}`);
  }
  return value;
}

export function resolveInside(root: string, ...parts: string[]): string {
  const rootResolved = resolve(root);
  const candidate = resolve(rootResolved, ...parts);
  const rel = relative(rootResolved, candidate);
  if (rel.startsWith("..") || rel === ".." || rel.includes(`..\\`) || rel.includes("../")) {
    throw new Error(`Path escapes root: ${candidate}`);
  }
  return candidate;
}
```

- [ ] **Step 4: Implement platform context adapters**

Create `runtime/platform-adapters/codex.ts`:

```ts
export interface WorkContextInput {
  workId: string;
  title: string;
}

export function renderAgentsMd(input: WorkContextInput): string {
  return `# PineapplePen Work Context: ${input.title}

This vault is a PineapplePen work project.

Work id: \`${input.workId}\`

## Operating Rules

- Use PineapplePen skills for work creation, ontology edits, style learning, and story verification.
- Treat Markdown files in this vault as the source of truth.
- Treat \`.pineapplepen/index/*.json\` as derived artifacts.
- Read \`.pineapplepen/context/work-brief.md\`, \`.pineapplepen/context/canon-summary.md\`, \`.pineapplepen/context/style-summary.md\`, and \`.pineapplepen/context/active-stage.md\` before changing canon.
- Write character and world entries as concise affirmative canon statements.
- Do not use a standalone PineapplePen CLI.
`;
}

export function renderCodexMd(input: WorkContextInput): string {
  return `# CODEX Context: ${input.title}

Codex should follow \`AGENTS.md\` first.

Primary context files:

- \`.pineapplepen/context/work-brief.md\`
- \`.pineapplepen/context/canon-summary.md\`
- \`.pineapplepen/context/style-summary.md\`
- \`.pineapplepen/context/active-stage.md\`
`;
}
```

Create `runtime/platform-adapters/claude.ts`:

```ts
import type { WorkContextInput } from "./codex.js";

export function renderClaudeMd(input: WorkContextInput): string {
  return `# PineapplePen Work Context: ${input.title}

This vault is a PineapplePen work project.

Work id: \`${input.workId}\`

## Skill Use

- Use PineapplePen skills before editing work creation, ontology, style, or story files.
- Treat Markdown files in this vault as the source of truth.
- Treat \`.pineapplepen/index/*.json\` as derived artifacts.
- Read \`.pineapplepen/context/work-brief.md\`, \`.pineapplepen/context/canon-summary.md\`, \`.pineapplepen/context/style-summary.md\`, and \`.pineapplepen/context/active-stage.md\` before changing canon.
- Write character and world entries as concise affirmative canon statements.
- Do not use a standalone PineapplePen CLI.
`;
}
```

- [ ] **Step 5: Implement project context summaries**

Create `runtime/project-context.ts`:

```ts
import type { PipelineStageId } from "./types.js";

export function renderWorkBrief(title: string, workId: string): string {
  return `# Work Brief

Title: ${title}
Work id: ${workId}

This work has not completed the creation pipeline.
`;
}

export function renderCanonSummary(): string {
  return `# Canon Summary

No canon entries have been confirmed.
`;
}

export function renderStyleSummary(): string {
  return `# Style Summary

No style profile has been learned.
`;
}

export function renderActiveStage(stage: PipelineStageId): string {
  return `# Active Stage

Current creation pipeline stage: ${stage}
`;
}
```

- [ ] **Step 6: Implement vault creation**

Create `runtime/vault-ops.ts`:

```ts
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { renderClaudeMd } from "./platform-adapters/claude.js";
import { renderAgentsMd, renderCodexMd } from "./platform-adapters/codex.js";
import { assertSafeSegment, resolveInside } from "./path-safety.js";
import { renderActiveStage, renderCanonSummary, renderStyleSummary, renderWorkBrief } from "./project-context.js";

export interface CreateWorkVaultInput {
  projectsRoot: string;
  workId: string;
  title: string;
  platforms: Array<"codex" | "claude">;
}

export interface CreatedWorkVault {
  workId: string;
  root: string;
}

const DIRECTORIES = [
  ".obsidian",
  ".pineapplepen/context",
  ".pineapplepen/state",
  ".pineapplepen/index",
  ".pineapplepen/logs",
  "00_project",
  "10_ontology/characters",
  "10_ontology/world",
  "10_ontology/places",
  "10_ontology/events",
  "10_ontology/rules",
  "20_style/references",
  "30_story/arcs",
  "30_story/chapters",
  "30_story/scenes",
  "30_story/drafts",
];

export async function createWorkVault(input: CreateWorkVaultInput): Promise<CreatedWorkVault> {
  const workId = assertSafeSegment(input.workId, "work id");
  const root = resolveInside(input.projectsRoot, workId);

  for (const dir of DIRECTORIES) {
    await mkdir(join(root, dir), { recursive: true });
  }

  await writeFile(join(root, "AGENTS.md"), renderAgentsMd(input), "utf8");
  await writeFile(join(root, "CLAUDE.md"), renderClaudeMd(input), "utf8");
  await writeFile(join(root, "CODEX.md"), renderCodexMd(input), "utf8");
  await writeFile(join(root, ".pineapplepen", "context", "work-brief.md"), renderWorkBrief(input.title, workId), "utf8");
  await writeFile(join(root, ".pineapplepen", "context", "canon-summary.md"), renderCanonSummary(), "utf8");
  await writeFile(join(root, ".pineapplepen", "context", "style-summary.md"), renderStyleSummary(), "utf8");
  await writeFile(join(root, ".pineapplepen", "context", "active-stage.md"), renderActiveStage("keywords"), "utf8");
  await writeFile(
    join(root, ".pineapplepen", "project.json"),
    `${JSON.stringify({
      schema_version: 1,
      work_id: workId,
      title: input.title,
      active_stage: "keywords",
      enabled_platforms: input.platforms,
      local_skill_overrides: [],
      index_version: 1,
    }, null, 2)}\n`,
    "utf8",
  );
  await writeFile(join(root, ".pineapplepen", "state", "active-skill.json"), "{\n  \"active\": null\n}\n", "utf8");
  await writeFile(join(root, ".pineapplepen", "state", "last-validation.json"), "{\n  \"ok\": true,\n  \"checks\": []\n}\n", "utf8");
  await writeFile(join(root, ".pineapplepen", "logs", "skill-runs.jsonl"), "", "utf8");

  return { workId, root };
}
```

- [ ] **Step 7: Add template directory markers**

Create empty `.gitkeep` files at every `templates/vault/**/.gitkeep` path listed in this task.

- [ ] **Step 8: Run vault tests**

Run:

```powershell
node --import tsx --test tests/vault-ops.test.ts
```

Expected: PASS.

- [ ] **Step 9: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 10: Commit**

Run:

```powershell
git add runtime/path-safety.ts runtime/vault-ops.ts runtime/project-context.ts runtime/platform-adapters/codex.ts runtime/platform-adapters/claude.ts templates/vault tests/vault-ops.test.ts
git commit -m "Create PineapplePen work vault template" -m "Constraint: Each work needs project-local Codex and Claude context files." -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: Keep generated context files short and point long context to .pineapplepen/context." -m "Tested: npm run verify" -m "Not-tested: Real Codex and Claude plugin loading is covered by asset tasks."
```

Expected: commit succeeds.

---

### Task 4: Creation Pipeline State Machine

**Files:**
- Create: `runtime/question-pipeline.ts`
- Test: `tests/question-pipeline.test.ts`

- [ ] **Step 1: Write the failing pipeline tests**

Create `tests/question-pipeline.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import {
  createInitialPipelineState,
  confirmStage,
  getCurrentStage,
  STAGE_FILES,
} from "../runtime/question-pipeline.js";

test("starts at keywords", () => {
  const state = createInitialPipelineState();
  assert.equal(getCurrentStage(state), "keywords");
  assert.equal(state.stages.keywords.status, "active");
});

test("confirms stage and advances to next stage", () => {
  const state = createInitialPipelineState();
  const next = confirmStage(state, "keywords", "memory, gate, winter");
  assert.equal(next.stages.keywords.status, "confirmed");
  assert.equal(next.stages.keywords.artifact_path, STAGE_FILES.keywords);
  assert.equal(next.stages.concept.status, "active");
  assert.equal(getCurrentStage(next), "concept");
});

test("rejects out-of-order confirmation", () => {
  const state = createInitialPipelineState();
  assert.throws(() => confirmStage(state, "premise", "A guard protects a secret gate."), /not active/);
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/question-pipeline.test.ts
```

Expected: FAIL with a module resolution error for `runtime/question-pipeline.ts`.

- [ ] **Step 3: Implement the pipeline state machine**

Create `runtime/question-pipeline.ts`:

```ts
import type { PipelineStageId } from "./types.js";

export const PIPELINE_STAGES: PipelineStageId[] = [
  "keywords",
  "concept",
  "premise",
  "logline",
  "short-synopsis",
  "synopsis",
];

export const STAGE_FILES: Record<PipelineStageId, string> = {
  keywords: "00_project/01_keywords.md",
  concept: "00_project/02_concept.md",
  premise: "00_project/03_premise.md",
  logline: "00_project/04_logline.md",
  "short-synopsis": "00_project/05_short-synopsis.md",
  synopsis: "00_project/06_synopsis.md",
};

export type StageStatus = "pending" | "active" | "confirmed";

export interface PipelineStageState {
  id: PipelineStageId;
  status: StageStatus;
  artifact_path: string;
  confirmed_text?: string;
}

export interface CreationPipelineState {
  schema_version: 1;
  stages: Record<PipelineStageId, PipelineStageState>;
}

export function createInitialPipelineState(): CreationPipelineState {
  const stages = Object.fromEntries(
    PIPELINE_STAGES.map((stage, index) => [
      stage,
      {
        id: stage,
        status: index === 0 ? "active" : "pending",
        artifact_path: STAGE_FILES[stage],
      },
    ]),
  ) as Record<PipelineStageId, PipelineStageState>;

  return { schema_version: 1, stages };
}

export function getCurrentStage(state: CreationPipelineState): PipelineStageId | null {
  return PIPELINE_STAGES.find((stage) => state.stages[stage].status === "active") ?? null;
}

export function confirmStage(
  state: CreationPipelineState,
  stage: PipelineStageId,
  confirmedText: string,
): CreationPipelineState {
  if (state.stages[stage].status !== "active") {
    throw new Error(`Stage ${stage} is not active`);
  }

  const next = structuredClone(state) as CreationPipelineState;
  next.stages[stage] = {
    ...next.stages[stage],
    status: "confirmed",
    confirmed_text: confirmedText,
  };

  const currentIndex = PIPELINE_STAGES.indexOf(stage);
  const nextStage = PIPELINE_STAGES[currentIndex + 1];
  if (nextStage) {
    next.stages[nextStage] = {
      ...next.stages[nextStage],
      status: "active",
    };
  }

  return next;
}
```

- [ ] **Step 4: Run pipeline tests**

Run:

```powershell
node --import tsx --test tests/question-pipeline.test.ts
```

Expected: PASS.

- [ ] **Step 5: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add runtime/question-pipeline.ts tests/question-pipeline.test.ts
git commit -m "Model the work creation pipeline" -m "Constraint: Confirmed stage artifacts gate progression through the work setup flow." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Do not skip stages or mark generated candidates as confirmed artifacts." -m "Tested: npm run verify" -m "Not-tested: Interactive agent questioning is represented by Task 8 skill documents."
```

Expected: commit succeeds.

---

### Task 5: State Files, Skill Logs, and Stage Artifacts

**Files:**
- Create: `runtime/skill-state.ts`
- Modify: `runtime/vault-ops.ts`
- Test: `tests/skill-state.test.ts`

- [ ] **Step 1: Write the failing state tests**

Create `tests/skill-state.test.ts`:

```ts
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWorkVault } from "../runtime/vault-ops.js";
import { appendSkillRunLog, readPipelineState, writePipelineState } from "../runtime/skill-state.js";
import { confirmStage } from "../runtime/question-pipeline.js";

test("writes and reads creation pipeline state", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-state-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["codex"],
    });
    const initial = await readPipelineState(vault.root);
    const next = confirmStage(initial, "keywords", "gate, winter, oath");
    await writePipelineState(vault.root, next);
    const readBack = await readPipelineState(vault.root);
    assert.equal(readBack.stages.keywords.status, "confirmed");
    assert.equal(readBack.stages.concept.status, "active");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("appends skill run log entries as jsonl", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-state-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["claude"],
    });
    await appendSkillRunLog(vault.root, {
      skill: "add-work",
      platform: "claude",
      agent_role: "concept-interviewer",
      input_summary: "confirmed keywords",
      changed_paths: ["00_project/01_keywords.md"],
      validation_status: "passed",
      follow_up: "continue to concept",
    });
    const log = await readFile(join(vault.root, ".pineapplepen", "logs", "skill-runs.jsonl"), "utf8");
    const entry = JSON.parse(log.trim());
    assert.equal(entry.skill, "add-work");
    assert.equal(entry.validation_status, "passed");
    assert.ok(entry.timestamp);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/skill-state.test.ts
```

Expected: FAIL with a module resolution error for `runtime/skill-state.ts`.

- [ ] **Step 3: Implement state helpers**

Create `runtime/skill-state.ts`:

```ts
import { readFile, writeFile, appendFile } from "node:fs/promises";
import { join } from "node:path";
import { createInitialPipelineState, type CreationPipelineState } from "./question-pipeline.js";

export interface SkillRunLogInput {
  skill: string;
  platform: "codex" | "claude";
  agent_role: string;
  input_summary: string;
  changed_paths: string[];
  validation_status: "passed" | "failed";
  follow_up: string;
}

export async function readPipelineState(vaultRoot: string): Promise<CreationPipelineState> {
  const path = join(vaultRoot, ".pineapplepen", "state", "creation-pipeline.json");
  try {
    return JSON.parse(await readFile(path, "utf8")) as CreationPipelineState;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      const initial = createInitialPipelineState();
      await writePipelineState(vaultRoot, initial);
      return initial;
    }
    throw error;
  }
}

export async function writePipelineState(vaultRoot: string, state: CreationPipelineState): Promise<void> {
  await writeFile(
    join(vaultRoot, ".pineapplepen", "state", "creation-pipeline.json"),
    `${JSON.stringify(state, null, 2)}\n`,
    "utf8",
  );
}

export async function appendSkillRunLog(vaultRoot: string, input: SkillRunLogInput): Promise<void> {
  const entry = {
    timestamp: new Date().toISOString(),
    ...input,
  };
  await appendFile(
    join(vaultRoot, ".pineapplepen", "logs", "skill-runs.jsonl"),
    `${JSON.stringify(entry)}\n`,
    "utf8",
  );
}
```

- [ ] **Step 4: Initialize pipeline state during vault creation**

Modify `runtime/vault-ops.ts`:

```ts
import { createInitialPipelineState } from "./question-pipeline.js";
```

Add this write after `last-validation.json`:

```ts
  await writeFile(
    join(root, ".pineapplepen", "state", "creation-pipeline.json"),
    `${JSON.stringify(createInitialPipelineState(), null, 2)}\n`,
    "utf8",
  );
```

- [ ] **Step 5: Run state tests**

Run:

```powershell
node --import tsx --test tests/skill-state.test.ts
```

Expected: PASS.

- [ ] **Step 6: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 7: Commit**

Run:

```powershell
git add runtime/skill-state.ts runtime/vault-ops.ts tests/skill-state.test.ts
git commit -m "Persist skill state and run logs" -m "Constraint: Agent actions need durable evidence without a standalone CLI transcript." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Keep skill-runs.jsonl append-only unless a migration explicitly changes the log contract." -m "Tested: npm run verify" -m "Not-tested: Concurrent writes are not part of the single-agent MVP."
```

Expected: commit succeeds.

---

### Task 6: Ontology Entry Creation and Rule Checks

**Files:**
- Create: `runtime/rule-checks.ts`
- Create: `runtime/ontology.ts`
- Test: `tests/ontology.test.ts`

- [ ] **Step 1: Write the failing ontology tests**

Create `tests/ontology.test.ts`:

```ts
import assert from "node:assert/strict";
import test from "node:test";
import { validateCanonBody } from "../runtime/rule-checks.js";
import { renderCharacterEntry, renderWorldEntry } from "../runtime/ontology.js";

test("renders concise character entry", () => {
  const markdown = renderCharacterEntry({
    id: "char-arin",
    name: "Arin",
    tags: ["character", "protagonist"],
    facts: [
      "Arin guards the North Gate.",
      "Arin values public duty over private safety.",
    ],
    relations: [
      { target: "place-north-gate", relation: "guards", status: "confirmed" },
    ],
  });

  assert.match(markdown, /id: char-arin/);
  assert.match(markdown, /# Arin/);
  assert.match(markdown, /Arin guards the North Gate\./);
  assert.doesNotMatch(markdown, /not a coward/);
});

test("renders world entry", () => {
  const markdown = renderWorldEntry({
    id: "rule-gate-oath",
    type: "rule",
    name: "Gate Oath",
    tags: ["rule"],
    facts: ["The Gate Oath binds guards to the North Gate until sunrise."],
    relations: [],
  });

  assert.match(markdown, /type: rule/);
  assert.match(markdown, /# Gate Oath/);
});

test("flags negative and comparative canon prose", () => {
  const result = validateCanonBody("Arin is not a coward.\nArin is different from ordinary guards.\n");
  assert.equal(result.ok, false);
  assert.deepEqual(result.violations.map((item) => item.kind), ["negative", "comparative"]);
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/ontology.test.ts
```

Expected: FAIL with module resolution errors for `runtime/rule-checks.ts` and `runtime/ontology.ts`.

- [ ] **Step 3: Implement rule checks**

Create `runtime/rule-checks.ts`:

```ts
export interface RuleViolation {
  kind: "negative" | "comparative" | "ornamental";
  line: number;
  text: string;
}

export interface RuleCheckResult {
  ok: boolean;
  violations: RuleViolation[];
}

const NEGATIVE_RE = /\b(not|never|no longer|without|cannot|can't|isn't|aren't|wasn't|weren't)\b/i;
const COMPARATIVE_RE = /\b(different from|unlike|rather than|more than|less than|as opposed to|instead of)\b/i;
const ORNAMENTAL_RE = /\b(beautiful|tragic|fate|destiny|glorious|shimmering|haunting)\b/i;

export function validateCanonBody(body: string): RuleCheckResult {
  const violations: RuleViolation[] = [];
  const lines = body.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (NEGATIVE_RE.test(line)) violations.push({ kind: "negative", line: index + 1, text: line });
    if (COMPARATIVE_RE.test(line)) violations.push({ kind: "comparative", line: index + 1, text: line });
    if (ORNAMENTAL_RE.test(line)) violations.push({ kind: "ornamental", line: index + 1, text: line });
  });
  return { ok: violations.length === 0, violations };
}
```

- [ ] **Step 4: Implement ontology rendering**

Create `runtime/ontology.ts`:

```ts
import { serializeMarkdown } from "./frontmatter.js";
import { validateCanonBody } from "./rule-checks.js";
import type { OntologyNodeType, RelationRecord } from "./types.js";

export interface CharacterEntryInput {
  id: string;
  name: string;
  tags: string[];
  facts: string[];
  relations: RelationRecord[];
}

export interface WorldEntryInput {
  id: string;
  type: Exclude<OntologyNodeType, "character" | "work" | "style" | "story-unit">;
  name: string;
  tags: string[];
  facts: string[];
  relations: RelationRecord[];
}

export function renderCharacterEntry(input: CharacterEntryInput): string {
  return renderOntologyEntry({
    id: input.id,
    type: "character",
    name: input.name,
    tags: input.tags,
    facts: input.facts,
    relations: input.relations,
  });
}

export function renderWorldEntry(input: WorldEntryInput): string {
  return renderOntologyEntry(input);
}

function renderOntologyEntry(input: CharacterEntryInput & { type: OntologyNodeType | string }): string {
  const body = `# ${input.name}\n\n${input.facts.map((fact) => fact.trim()).filter(Boolean).join("\n")}\n`;
  const check = validateCanonBody(body);
  if (!check.ok) {
    throw new Error(`Canon body failed rule checks: ${check.violations.map((item) => item.kind).join(", ")}`);
  }

  return serializeMarkdown(
    {
      id: input.id,
      type: input.type,
      name: input.name,
      status: "confirmed",
      tags: input.tags,
      relations: input.relations,
    },
    body,
  );
}
```

- [ ] **Step 5: Run ontology tests**

Run:

```powershell
node --import tsx --test tests/ontology.test.ts
```

Expected: PASS.

- [ ] **Step 6: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 7: Commit**

Run:

```powershell
git add runtime/rule-checks.ts runtime/ontology.ts tests/ontology.test.ts
git commit -m "Render concise ontology entries" -m "Constraint: Character and world canon must use affirmative setting facts." -m "Rejected: Freeform prose entries | They weaken SSOT and make review harder." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Expand rule checks with fixtures before broadening prose generation." -m "Tested: npm run verify" -m "Not-tested: Korean-language rule checking is not implemented in the MVP."
```

Expected: commit succeeds.

---

### Task 7: Lightweight Ontology Indexes

**Files:**
- Create: `runtime/ontology-index.ts`
- Test: `tests/ontology-index.test.ts`

- [ ] **Step 1: Write the failing index tests**

Create `tests/ontology-index.test.ts`:

```ts
import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { rebuildIndexes } from "../runtime/ontology-index.js";
import { renderCharacterEntry, renderWorldEntry } from "../runtime/ontology.js";

test("rebuilds graph, search, and backlink indexes from Markdown", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-index-"));
  try {
    await mkdir(join(root, "10_ontology", "characters"), { recursive: true });
    await mkdir(join(root, "10_ontology", "places"), { recursive: true });
    await mkdir(join(root, ".pineapplepen", "index"), { recursive: true });
    await writeFile(join(root, "10_ontology", "characters", "arin.md"), renderCharacterEntry({
      id: "char-arin",
      name: "Arin",
      tags: ["character"],
      facts: ["Arin guards the [[North Gate]]."],
      relations: [{ target: "place-north-gate", relation: "guards", status: "confirmed" }],
    }));
    await writeFile(join(root, "10_ontology", "places", "north-gate.md"), renderWorldEntry({
      id: "place-north-gate",
      type: "place",
      name: "North Gate",
      tags: ["place"],
      facts: ["The North Gate controls winter road access."],
      relations: [],
    }));

    const indexes = await rebuildIndexes(root);
    assert.equal(indexes.graph.nodes.length, 2);
    assert.equal(indexes.graph.edges.length, 1);
    assert.equal(indexes.search.entries.length, 2);
    assert.deepEqual(indexes.backlinks["North Gate"], ["10_ontology/characters/arin.md"]);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/ontology-index.test.ts
```

Expected: FAIL with a module resolution error for `runtime/ontology-index.ts`.

- [ ] **Step 3: Implement index rebuilding**

Create `runtime/ontology-index.ts`:

```ts
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";
import { parseMarkdown } from "./frontmatter.js";
import type { GraphEdge, GraphIndex, GraphNode, RelationRecord } from "./types.js";

export interface SearchEntry {
  id: string;
  title: string;
  type: string;
  source_file: string;
  tags: string[];
  text: string;
}

export interface SearchIndex {
  schema_version: 1;
  entries: SearchEntry[];
}

export type BacklinkIndex = Record<string, string[]>;

export interface RebuiltIndexes {
  graph: GraphIndex;
  search: SearchIndex;
  backlinks: BacklinkIndex;
}

export async function rebuildIndexes(vaultRoot: string): Promise<RebuiltIndexes> {
  const files = await listMarkdownFiles(vaultRoot);
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const entries: SearchEntry[] = [];
  const backlinks: BacklinkIndex = {};

  for (const file of files) {
    const rel = toPosix(relative(vaultRoot, file));
    const doc = parseMarkdown(await readFile(file, "utf8"));
    const id = stringValue(doc.frontmatter.id);
    const type = stringValue(doc.frontmatter.type);
    const name = stringValue(doc.frontmatter.name) || headingTitle(doc.body) || id;
    const tags = Array.isArray(doc.frontmatter.tags) ? doc.frontmatter.tags.map(String) : [];

    if (id && type) {
      nodes.push({ id, type, label: name, source_file: rel, tags });
      for (const relation of relationValues(doc.frontmatter.relations)) {
        edges.push({
          source: id,
          target: relation.target,
          relation: relation.relation,
          status: relation.status,
          source_file: rel,
          evidence: relation.evidence,
        });
      }
      entries.push({
        id,
        title: name,
        type,
        source_file: rel,
        tags,
        text: stripMarkdown(doc.body).slice(0, 500),
      });
    }

    for (const link of wikilinks(doc.body)) {
      backlinks[link] = [...(backlinks[link] ?? []), rel];
    }
  }

  const graph: GraphIndex = { schema_version: 1, nodes, edges };
  const search: SearchIndex = { schema_version: 1, entries };
  const indexDir = join(vaultRoot, ".pineapplepen", "index");
  await mkdir(indexDir, { recursive: true });
  await writeFile(join(indexDir, "graph.json"), `${JSON.stringify(graph, null, 2)}\n`, "utf8");
  await writeFile(join(indexDir, "search.json"), `${JSON.stringify(search, null, 2)}\n`, "utf8");
  await writeFile(join(indexDir, "backlinks.json"), `${JSON.stringify(backlinks, null, 2)}\n`, "utf8");

  return { graph, search, backlinks };
}

async function listMarkdownFiles(root: string): Promise<string[]> {
  const ignored = new Set([".git", "node_modules"]);
  const out: string[] = [];

  async function walk(dir: string): Promise<void> {
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (ignored.has(entry.name)) continue;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        await walk(full);
      } else if (entry.isFile() && extname(entry.name).toLowerCase() === ".md") {
        out.push(full);
      }
    }
  }

  await walk(root);
  return out.sort();
}

function relationValues(value: unknown): RelationRecord[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is RelationRecord => {
    if (!item || typeof item !== "object") return false;
    const record = item as Record<string, unknown>;
    return typeof record.target === "string"
      && typeof record.relation === "string"
      && (record.status === "confirmed" || record.status === "inferred" || record.status === "needs-review");
  });
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function headingTitle(body: string): string {
  return /^#\s+(.+)$/m.exec(body)?.[1]?.trim() ?? "";
}

function stripMarkdown(body: string): string {
  return body.replace(/\[\[([^\]]+)\]\]/g, "$1").replace(/^#+\s+/gm, "").trim();
}

function wikilinks(body: string): string[] {
  return [...body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)].map((match) => match[1] ?? "");
}

function toPosix(path: string): string {
  return path.split(sep).join("/");
}
```

- [ ] **Step 4: Run index tests**

Run:

```powershell
node --import tsx --test tests/ontology-index.test.ts
```

Expected: PASS.

- [ ] **Step 5: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 6: Commit**

Run:

```powershell
git add runtime/ontology-index.ts tests/ontology-index.test.ts
git commit -m "Build lightweight vault indexes" -m "Constraint: JSON indexes are rebuildable derivatives of Markdown canon." -m "Rejected: Heavy semantic graph pipeline | The MVP only needs explicit text-native relationships and wikilinks." -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: Keep graph edges provenance-aware and avoid inferred edges unless an agent marks them explicitly." -m "Tested: npm run verify" -m "Not-tested: Large vault performance is not measured in the MVP."
```

Expected: commit succeeds.

---

### Task 8: Plugin Assets, Rules, Agents, Skills, and Hooks

**Files:**
- Create: `.codex-plugin/plugin.json`
- Create: `.claude-plugin/plugin.json`
- Create: `rules/factual-sentence-policy.md`
- Create: `rules/ontology-ssot-policy.md`
- Create: `rules/character-world-entry-policy.md`
- Create: `rules/work-creation-pipeline-policy.md`
- Create: `rules/style-learning-policy.md`
- Create: `rules/story-consistency-policy.md`
- Create: `rules/agent-orchestration-policy.md`
- Create: `agents/concept-interviewer.md`
- Create: `agents/ontology-curator.md`
- Create: `agents/character-editor.md`
- Create: `agents/world-editor.md`
- Create: `agents/style-analyst.md`
- Create: `agents/story-writer.md`
- Create: `agents/continuity-reviewer.md`
- Create: `agents/canon-reviewer.md`
- Create: `skills/add-work/SKILL.md`
- Create: `skills/add-character/SKILL.md`
- Create: `skills/edit-character/SKILL.md`
- Create: `skills/add-world/SKILL.md`
- Create: `skills/edit-world/SKILL.md`
- Create: `skills/learn-style/SKILL.md`
- Create: `skills/write-story/SKILL.md`
- Create: `skills/verify-story-consistency/SKILL.md`
- Create: `hooks/session-start.md`
- Create: `hooks/prompt-submit.md`
- Create: `hooks/post-write.md`
- Create: `hooks/stop-verification.md`
- Test: `tests/assets.test.ts`

- [ ] **Step 1: Write the failing asset tests**

Create `tests/assets.test.ts`:

```ts
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const requiredFiles = [
  ".codex-plugin/plugin.json",
  ".claude-plugin/plugin.json",
  "rules/factual-sentence-policy.md",
  "rules/ontology-ssot-policy.md",
  "rules/character-world-entry-policy.md",
  "rules/work-creation-pipeline-policy.md",
  "rules/style-learning-policy.md",
  "rules/story-consistency-policy.md",
  "rules/agent-orchestration-policy.md",
  "agents/concept-interviewer.md",
  "agents/ontology-curator.md",
  "agents/character-editor.md",
  "agents/world-editor.md",
  "agents/style-analyst.md",
  "agents/story-writer.md",
  "agents/continuity-reviewer.md",
  "agents/canon-reviewer.md",
  "skills/add-work/SKILL.md",
  "skills/add-character/SKILL.md",
  "skills/edit-character/SKILL.md",
  "skills/add-world/SKILL.md",
  "skills/edit-world/SKILL.md",
  "skills/learn-style/SKILL.md",
  "skills/write-story/SKILL.md",
  "skills/verify-story-consistency/SKILL.md",
  "hooks/session-start.md",
  "hooks/prompt-submit.md",
  "hooks/post-write.md",
  "hooks/stop-verification.md",
];

test("plugin assets exist and are non-empty", async () => {
  for (const file of requiredFiles) {
    const content = await readFile(file, "utf8");
    assert.ok(content.trim().length > 40, `${file} should be substantive`);
  }
});

test("add-work skill declares the full creation pipeline", async () => {
  const content = await readFile("skills/add-work/SKILL.md", "utf8");
  for (const stage of ["keywords", "concept", "premise", "logline", "short synopsis", "synopsis"]) {
    assert.match(content, new RegExp(stage, "i"));
  }
});

test("rules include affirmative canon policy", async () => {
  const content = await readFile("rules/factual-sentence-policy.md", "utf8");
  assert.match(content, /affirmative/i);
  assert.match(content, /source of truth/i);
});
```

- [ ] **Step 2: Run the tests to verify failure**

Run:

```powershell
node --import tsx --test tests/assets.test.ts
```

Expected: FAIL because asset files do not exist.

- [ ] **Step 3: Create plugin manifests**

Create `.codex-plugin/plugin.json`:

```json
{
  "name": "pineapplepen",
  "version": "0.1.0",
  "description": "Agent-first fiction writing skills for Codex",
  "skills": "./skills/",
  "interface": {
    "displayName": "PineapplePen",
    "shortDescription": "Fiction project vaults, canon ontology, and writing workflows",
    "developerName": "PineapplePen",
    "category": "Writing",
    "capabilities": ["Read", "Write", "Interactive"],
    "defaultPrompt": ["Create a new work", "Add a character", "Refine worldbuilding"]
  }
}
```

Create `.claude-plugin/plugin.json`:

```json
{
  "name": "pineapplepen",
  "version": "0.1.0",
  "description": "Agent-first fiction writing skills for Claude",
  "skills": "./skills/",
  "capabilities": ["Read", "Write", "Interactive"]
}
```

- [ ] **Step 4: Create rule files**

Create `rules/factual-sentence-policy.md`:

```md
# Factual Sentence Policy

Canon documents are source of truth files. They use concise affirmative sentences that state what is true in the work.

Use:
- Arin guards the North Gate.
- The Gate Oath binds guards until sunrise.

Do not use:
- Arin is not a coward.
- Arin is different from ordinary guards.
- Arin stands with tragic beauty.
```

Create `rules/ontology-ssot-policy.md`:

```md
# Ontology SSOT Policy

PineapplePen stores confirmed canon in Markdown source of truth files and treats JSON indexes as rebuildable artifacts.

- Confirmed canon lives in work vault Markdown files.
- `.pineapplepen/index/*.json` files are derived from Markdown.
- Agent output that conflicts with Markdown source of truth requires review before it becomes canon.
```

Create `rules/character-world-entry-policy.md`:

```md
# Character World Entry Policy

PineapplePen character and world entries contain only compact setting facts with terminal sentence endings.

- Character entries state identity, role, traits, relationships, and current status.
- World entries state places, rules, institutions, events, and artifacts.
- Entries omit praise, mood description, comparison, and unsupported implication.
```

Create `rules/work-creation-pipeline-policy.md`:

```md
# Work Creation Pipeline Policy

PineapplePen creates works through keywords, concept, premise, logline, short synopsis, and synopsis artifacts.

- Every stage stores candidates and the confirmed artifact under `00_project/`.
- A later stage starts after the previous stage is confirmed.
- Questions use elimination and selection until one artifact is accepted as source of truth.
```

Create `rules/style-learning-policy.md`:

```md
# Style Learning Policy

PineapplePen style learning captures observable persona, diction, rhythm, and narrative habits as source of truth.

- Style notes describe repeatable traits seen in samples.
- Style notes separate evidence from recommendation.
- Style notes avoid inventing author biography or intent.
```

Create `rules/story-consistency-policy.md`:

```md
# Story Consistency Policy

PineapplePen story drafts are checked against prior story units, next planned units, active characters, and canon facts.

- A draft cites the context files that shaped it.
- Continuity review reports contradictions, unsupported additions, and timeline gaps.
- Story text becomes accepted only after review findings are resolved or documented.
```

Create `rules/agent-orchestration-policy.md`:

```md
# Agent Orchestration Policy

PineapplePen skills delegate bounded writing, curation, and review work to agents with explicit inputs and outputs.

- The calling skill injects the active vault context.
- Drafting agents write; review agents verify; curator agents update canon.
- No agent approves its own story draft as final.
```

- [ ] **Step 5: Create agent files**

For agent files, use the exact title and purpose below, followed by the common sections shown after the table.

| File | Title | Purpose |
| --- | --- | --- |
| `agents/concept-interviewer.md` | Concept Interviewer | Guides the work creation pipeline through structured questions, elimination, and final confirmation for each stage. |
| `agents/ontology-curator.md` | Ontology Curator | Converts confirmed material into compact canon entries, relations, and indexable Markdown source of truth files. |
| `agents/character-editor.md` | Character Editor | Adds and revises character facts, relationships, traits, roles, and status without decorative prose. |
| `agents/world-editor.md` | World Editor | Adds and revises places, rules, institutions, events, artifacts, and world mechanics as factual entries. |
| `agents/style-analyst.md` | Style Analyst | Extracts observable voice, persona, rhythm, diction, and recurring narrative habits from supplied samples. |
| `agents/story-writer.md` | Story Writer | Drafts story units from injected context and leaves acceptance to reviewer agents. |
| `agents/continuity-reviewer.md` | Continuity Reviewer | Checks a story unit against prior units, planned next units, active characters, and timeline facts. |
| `agents/canon-reviewer.md` | Canon Reviewer | Checks generated or edited text against ontology entries and reports unsupported claims. |

Agent file assembly:

```md
# Title from the table

## Purpose

Purpose sentence from the table.
```

Common sections for every agent file:

```md
## Inputs

- Active work context from `.pineapplepen/context/`.
- Relevant Markdown source of truth files.
- The current skill request.

## Output

- Concise Markdown or review findings for the calling skill.

## Constraints

- Follow `rules/factual-sentence-policy.md`.
- Preserve Markdown as the source of truth.
- Report unsupported claims instead of inventing canon.
```

- [ ] **Step 6: Create skill files**

For skill files, use the exact metadata and agent list below, plus the common workflow and validation sections. `skills/add-work/SKILL.md` uses the dedicated creation workflow shown after the table.

| File | Name | Description | Title | Required agent |
| --- | --- | --- | --- | --- |
| `skills/add-work/SKILL.md` | `add-work` | Use when creating a new PineapplePen work vault through the six-stage concept pipeline. | Add Work | `concept-interviewer` |
| `skills/add-character/SKILL.md` | `add-character` | Use when adding a confirmed character entry to the active work vault. | Add Character | `character-editor` |
| `skills/edit-character/SKILL.md` | `edit-character` | Use when revising an existing character entry in the active work vault. | Edit Character | `character-editor` |
| `skills/add-world/SKILL.md` | `add-world` | Use when adding a world, place, rule, institution, event, or artifact entry. | Add World | `world-editor` |
| `skills/edit-world/SKILL.md` | `edit-world` | Use when revising a world, place, rule, institution, event, or artifact entry. | Edit World | `world-editor` |
| `skills/learn-style/SKILL.md` | `learn-style` | Use when extracting style or persona guidance from supplied prose samples. | Learn Style | `style-analyst` |
| `skills/write-story/SKILL.md` | `write-story` | Use when drafting a story unit from a short plot and injected canon context. | Write Story | `story-writer`, `continuity-reviewer`, `canon-reviewer` |
| `skills/verify-story-consistency/SKILL.md` | `verify-story-consistency` | Use when checking a story unit against canon, prior story, and planned next story. | Verify Story Consistency | `continuity-reviewer`, `canon-reviewer` |

Skill file assembly:

```md
---
name: name from the table
description: description from the table
---

# Title from the table

## Required Agents

- Required agent from the table
```

Common skill body for every skill except the Add Work workflow:

```md
## Required Rules

- `rules/factual-sentence-policy.md`
- `rules/ontology-ssot-policy.md`

## Workflow

1. Read the active work context from `.pineapplepen/context/`.
2. Read only the Markdown files needed for the request.
3. Produce or update the requested Markdown source of truth files.
4. Rebuild `.pineapplepen/index/graph.json`, `.pineapplepen/index/search.json`, and `.pineapplepen/index/backlinks.json`.
5. Append `.pineapplepen/logs/skill-runs.jsonl`.
6. Report changed files and validation evidence.

## Validation

- The changed Markdown files are source of truth files.
- Derived indexes are rebuildable artifacts.
- The skill does not call a standalone PineapplePen CLI.
```

Add Work workflow:

```md
## Required Rules

- `rules/factual-sentence-policy.md`
- `rules/ontology-ssot-policy.md`
- `rules/work-creation-pipeline-policy.md`

## Workflow

1. Create the work vault structure.
2. Confirm keywords.
3. Confirm concept.
4. Confirm premise.
5. Confirm logline.
6. Confirm short synopsis.
7. Confirm synopsis.
8. Save each confirmed artifact under `00_project/`.
9. Update `.pineapplepen/state/creation-pipeline.json`.
10. Update `.pineapplepen/context/active-stage.md`.

## Validation

- All six pipeline stages have saved artifacts or explicit pending state.
- Confirmed artifacts use affirmative source of truth wording.
- The skill does not call a standalone PineapplePen CLI.
```

- [ ] **Step 7: Create hook files**

Create hook files with this exact event and responsibility matrix, followed by the common evidence section.

| File | Title | Event | Responsibility |
| --- | --- | --- | --- |
| `hooks/session-start.md` | Session Start | `session-start` | Loads the active work id, project context, platform instructions, and relevant `AGENTS.md`, `CODEX.md`, or `CLAUDE.md` context into the agent session. |
| `hooks/prompt-submit.md` | Prompt Submit | `prompt-submit` | Detects PineapplePen intent, selects the matching skill, and injects the active vault context before the skill runs. |
| `hooks/post-write.md` | Post Write | `post-write` | Rebuilds graph, search, and backlink indexes after Markdown source of truth files change. |
| `hooks/stop-verification.md` | Stop Verification | `stop-verification` | Verifies changed Markdown, index freshness, and skill log evidence before the agent claims completion. |

Hook file assembly:

```md
# Title from the table

## Event

Event value from the table.

## Responsibility

Responsibility sentence from the table.
```

Common evidence section for every hook file:

```md
## Required Evidence

- Active vault path.
- Work id from `.pineapplepen/project.json`.
- Changed files or selected skill when applicable.
```

- [ ] **Step 8: Run asset tests**

Run:

```powershell
node --import tsx --test tests/assets.test.ts
```

Expected: PASS.

- [ ] **Step 9: Run verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 10: Commit**

Run:

```powershell
git add .codex-plugin .claude-plugin rules agents skills hooks tests/assets.test.ts
git commit -m "Add PineapplePen plugin assets" -m "Constraint: User interaction happens through Codex and Claude skills, rules, agents, and hooks." -m "Rejected: Standalone CLI skill runner | It conflicts with the approved product surface." -m "Confidence: high" -m "Scope-risk: moderate" -m "Directive: Keep skill files as behavior contracts and keep runtime implementation in TypeScript modules." -m "Tested: npm run verify" -m "Not-tested: Installed plugin behavior inside real Codex and Claude sessions."
```

Expected: commit succeeds.

---

### Task 9: MVP Integration Flow

**Files:**
- Modify: `runtime/vault-ops.ts`
- Modify: `runtime/skill-state.ts`
- Create: `tests/mvp-flow.test.ts`

- [ ] **Step 1: Write the failing integration test**

Create `tests/mvp-flow.test.ts`:

```ts
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { rebuildIndexes } from "../runtime/ontology-index.js";
import { renderCharacterEntry } from "../runtime/ontology.js";
import { confirmStage } from "../runtime/question-pipeline.js";
import { appendSkillRunLog, readPipelineState, writePipelineState } from "../runtime/skill-state.js";
import { createWorkVault } from "../runtime/vault-ops.js";

test("MVP creates vault, confirms first stage, writes ontology, indexes, and logs", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-mvp-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["codex", "claude"],
    });

    const pipeline = await readPipelineState(vault.root);
    const nextPipeline = confirmStage(pipeline, "keywords", "gate, winter, oath");
    await writePipelineState(vault.root, nextPipeline);
    await writeFile(join(vault.root, "00_project", "01_keywords.md"), "# Keywords\n\ngate, winter, oath\n", "utf8");

    await writeFile(join(vault.root, "10_ontology", "characters", "arin.md"), renderCharacterEntry({
      id: "char-arin",
      name: "Arin",
      tags: ["character", "protagonist"],
      facts: ["Arin guards the North Gate."],
      relations: [],
    }));

    const indexes = await rebuildIndexes(vault.root);
    await appendSkillRunLog(vault.root, {
      skill: "add-work",
      platform: "codex",
      agent_role: "concept-interviewer",
      input_summary: "confirmed keywords and first character",
      changed_paths: ["00_project/01_keywords.md", "10_ontology/characters/arin.md"],
      validation_status: "passed",
      follow_up: "continue to concept",
    });

    assert.equal(indexes.graph.nodes.some((node) => node.id === "char-arin"), true);
    assert.match(await readFile(join(vault.root, "AGENTS.md"), "utf8"), /PineapplePen/);
    assert.match(await readFile(join(vault.root, ".pineapplepen", "logs", "skill-runs.jsonl"), "utf8"), /add-work/);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
```

- [ ] **Step 2: Run the integration test**

Run:

```powershell
node --import tsx --test tests/mvp-flow.test.ts
```

Expected: PASS if previous tasks are complete.

- [ ] **Step 3: Run full verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 4: Commit**

Run:

```powershell
git add tests/mvp-flow.test.ts
git commit -m "Verify the PineapplePen MVP flow" -m "Constraint: MVP proof must operate through runtime modules and generated plugin assets, not a standalone CLI." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Keep this flow as the baseline regression for vault creation, pipeline state, ontology entries, indexes, and logs." -m "Tested: npm run verify" -m "Not-tested: Live Codex and Claude hook execution."
```

Expected: commit succeeds.

---

### Task 10: Documentation and Final Verification

**Files:**
- Create: `README.md`
- Modify: `docs/superpowers/specs/2026-05-15-pineapplepen-design.md` only if implementation reveals a contract mismatch.

- [ ] **Step 1: Create README**

Create `README.md`:

```md
# PineapplePen

PineapplePen is an Agent-first fiction writing system for Codex and Claude.

It uses plugin-style skills, rules, agents, and hooks to manage isolated Obsidian work vaults. It does not provide a standalone user-facing CLI.

## MVP

- Work vault template under `projects/<work-id>/`.
- Project-local `AGENTS.md`, `CLAUDE.md`, and `CODEX.md`.
- Markdown source of truth.
- Creation pipeline from keywords through synopsis.
- Character and world ontology entries.
- Lightweight graph, search, and backlink indexes.

## Verification

Run:

```powershell
npm run verify
```
```

- [ ] **Step 2: Run full verification**

Run:

```powershell
npm run verify
```

Expected: PASS.

- [ ] **Step 3: Check git status**

Run:

```powershell
git status --short
```

Expected: only intentional files are modified or untracked.

- [ ] **Step 4: Commit**

Run:

```powershell
git add README.md docs/superpowers/specs/2026-05-15-pineapplepen-design.md
git commit -m "Document the PineapplePen MVP" -m "Constraint: README must preserve the no-standalone-CLI product boundary." -m "Confidence: high" -m "Scope-risk: narrow" -m "Directive: Keep documentation aligned with the spec before adding post-MVP story orchestration." -m "Tested: npm run verify" -m "Not-tested: Published plugin installation flow."
```

Expected: commit succeeds if files changed. If no spec changes were made, commit only `README.md`.

---

## Self-Review Checklist

- Spec coverage: Tasks 1-3 cover repository scaffold, plugin-shaped architecture, and work vault template. Tasks 4-5 cover creation pipeline state and skill logs. Tasks 6-7 cover ontology SSOT and lightweight indexes. Task 8 covers rules, agents, skills, hooks, and plugin manifests. Task 9 covers MVP integration. Task 10 covers README and final verification.
- MVP boundary: The plan does not create a standalone user-facing CLI. It creates TypeScript runtime modules and plugin assets.
- Story orchestration: The plan creates asset contracts for `write-story` and `verify-story-consistency`; full draft orchestration stays outside MVP execution.
- Type consistency: Shared type names are introduced in `runtime/types.ts` before subsequent tasks use them.
- Verification: Every implementation task ends with `npm run verify` and a Lore-style commit.
