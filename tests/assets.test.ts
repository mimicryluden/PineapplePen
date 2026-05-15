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

const skillContracts = [
  {
    file: "skills/add-work/SKILL.md",
    name: "add-work",
    description: "Use when creating a new PineapplePen work vault through the six-stage concept pipeline.",
    agents: ["concept-interviewer"],
  },
  {
    file: "skills/add-character/SKILL.md",
    name: "add-character",
    description: "Use when adding a confirmed character entry to the active work vault.",
    agents: ["character-editor"],
  },
  {
    file: "skills/edit-character/SKILL.md",
    name: "edit-character",
    description: "Use when revising an existing character entry in the active work vault.",
    agents: ["character-editor"],
  },
  {
    file: "skills/add-world/SKILL.md",
    name: "add-world",
    description: "Use when adding a world, place, rule, institution, event, or artifact entry.",
    agents: ["world-editor"],
  },
  {
    file: "skills/edit-world/SKILL.md",
    name: "edit-world",
    description: "Use when revising a world, place, rule, institution, event, or artifact entry.",
    agents: ["world-editor"],
  },
  {
    file: "skills/learn-style/SKILL.md",
    name: "learn-style",
    description: "Use when extracting style or persona guidance from supplied prose samples.",
    agents: ["style-analyst"],
  },
  {
    file: "skills/write-story/SKILL.md",
    name: "write-story",
    description: "Use when drafting a story unit from a short plot and injected canon context.",
    agents: ["story-writer", "continuity-reviewer", "canon-reviewer"],
  },
  {
    file: "skills/verify-story-consistency/SKILL.md",
    name: "verify-story-consistency",
    description: "Use when checking a story unit against canon, prior story, and planned next story.",
    agents: ["continuity-reviewer", "canon-reviewer"],
  },
] as const;

async function readAsset(file: string): Promise<string> {
  return readFile(file, "utf8");
}

function parseYamlFrontmatter(content: string): Record<string, string> {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  assert.ok(match, "skill should start with YAML frontmatter");
  const frontmatter = match[1];
  assert.ok(frontmatter, "skill frontmatter should not be empty");

  return Object.fromEntries(
    frontmatter.split(/\r?\n/).map((line) => {
      const separator = line.indexOf(":");
      assert.notEqual(separator, -1, `frontmatter line should be a key/value pair: ${line}`);
      return [line.slice(0, separator), line.slice(separator + 1).trim()];
    }),
  );
}

function requiredAgents(content: string): string[] {
  const match = content.match(/## Required Agents\r?\n([\s\S]*?)(?:\r?\n## |\r?\nRules:|$)/);
  assert.ok(match, "skill should declare a Required Agents section");
  const section = match[1];
  assert.ok(section, "Required Agents section should not be empty");

  return section
    .split(/\r?\n/)
    .map((line) => line.match(/^-\s+`([^`]+)`\s*$/)?.[1])
    .filter((agent): agent is string => Boolean(agent));
}

test("plugin assets exist and are substantive", async () => {
  for (const file of requiredFiles) {
    const content = await readAsset(file);
    assert.ok(content.trim().length > 120, `${file} should be substantive`);
  }
});

test("plugin manifests parse and expose skills directories", async () => {
  for (const file of [".codex-plugin/plugin.json", ".claude-plugin/plugin.json"]) {
    const manifest = JSON.parse(await readAsset(file)) as { name?: string; skills?: string };
    assert.equal(manifest.name, "pineapplepen");
    assert.equal(manifest.skills, "./skills/");
  }
});

test("skills declare required metadata and agent contracts", async () => {
  for (const contract of skillContracts) {
    const content = await readAsset(contract.file);
    const frontmatter = parseYamlFrontmatter(content);

    assert.equal(frontmatter.name, contract.name, `${contract.file} should declare its skill name`);
    assert.equal(
      frontmatter.description,
      contract.description,
      `${contract.file} should declare its skill description`,
    );
    assert.deepEqual(requiredAgents(content), contract.agents, `${contract.file} should declare required agents`);
  }
});

test("add-work skill declares the full confirmed creation pipeline", async () => {
  const content = await readAsset("skills/add-work/SKILL.md");
  for (const stage of ["keywords", "concept", "premise", "logline", "short synopsis", "synopsis"]) {
    assert.match(content, new RegExp(stage, "i"));
  }
  assert.match(content, /confirm/i);
  assert.match(content, /saved artifacts/i);
});

test("factual rule declares affirmative source-of-truth canon policy", async () => {
  const content = await readAsset("rules/factual-sentence-policy.md");
  assert.match(content, /affirmative/i);
  assert.match(content, /source of truth/i);
  assert.match(content, /canon/i);
});

test("assets use current metadata directory and no stale dot-pineapple paths", async () => {
  const combined = (await Promise.all(requiredFiles.map((file) => readAsset(file)))).join("\n");
  assert.doesNotMatch(combined, /\.pineapple\//);
  assert.match(combined, /\.pineapplepen\/context/);
  assert.match(combined, /\.pineapplepen\/index/);
  assert.match(combined, /\.pineapplepen\/creation-state\.json/);
  assert.match(combined, /\.pineapplepen\/skill-runs\.jsonl/);
  assert.match(combined, /\.pineapplepen\/project\.json/);
  assert.match(combined, /\.pineapplepen\/sessions/);
});

test("write-story delegates drafting and independent review", async () => {
  const content = await readAsset("skills/write-story/SKILL.md");
  assert.match(content, /story-writer/i);
  assert.match(content, /continuity-reviewer/i);
  assert.match(content, /canon-reviewer/i);
  assert.doesNotMatch(content, /self-approve/i);
});

test("assets do not suggest standalone CLI usage", async () => {
  const combined = (await Promise.all(requiredFiles.map((file) => readAsset(file)))).join("\n");
  assert.doesNotMatch(combined, /standalone (?:PineapplePen )?CLI/i);
  assert.doesNotMatch(combined, /command[- ]line interface/i);
  assert.doesNotMatch(combined, /\bpineapplepen\s+(?:add|write|verify|run)\b/i);
});
