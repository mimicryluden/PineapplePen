import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { rebuildIndexes } from "../runtime/ontology-index.js";
import { renderCharacterEntry } from "../runtime/ontology.js";
import { confirmStage } from "../runtime/question-pipeline.js";
import { appendSkillRunLog, readPipelineState, writePipelineState } from "../runtime/skill-state.js";
import { createWorkVault } from "../runtime/vault-ops.js";

test("MVP creates vault, confirms keywords, writes ontology, indexes, and logs", async () => {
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
    await writeFile(
      join(vault.root, "00_project", "01_keywords.md"),
      "# Keywords\n\ngate, winter, oath\n",
      "utf8",
    );

    await writeFile(
      join(vault.root, "10_ontology", "characters", "arin.md"),
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character", "protagonist"],
        facts: ["Arin guards [[North Gate]]."],
        relations: [],
      }),
      "utf8",
    );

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
    assert.equal(indexes.search.entries.some((entry) => entry.id === "char-arin"), true);
    assert.deepEqual(indexes.backlinks["North Gate"], ["10_ontology/characters/arin.md"]);

    const graphIndex = JSON.parse(
      await readFile(join(vault.root, ".pineapplepen", "index", "graph.json"), "utf8"),
    );
    const searchIndex = JSON.parse(
      await readFile(join(vault.root, ".pineapplepen", "index", "search.json"), "utf8"),
    );
    assert.equal(graphIndex.nodes.some((node: { id: string }) => node.id === "char-arin"), true);
    assert.equal(
      searchIndex.entries.some((entry: { id: string }) => entry.id === "char-arin"),
      true,
    );

    const workBrief = await readFile(
      join(vault.root, ".pineapplepen", "context", "work-brief.md"),
      "utf8",
    );
    const canonSummary = await readFile(
      join(vault.root, ".pineapplepen", "context", "canon-summary.md"),
      "utf8",
    );
    const styleSummary = await readFile(
      join(vault.root, ".pineapplepen", "context", "style-summary.md"),
      "utf8",
    );
    const activeStage = await readFile(
      join(vault.root, ".pineapplepen", "context", "active-stage.md"),
      "utf8",
    );
    assert.match(workBrief, /silver-gate/);
    assert.match(workBrief, /Silver Gate/);
    assert.match(canonSummary, /Canon Summary/);
    assert.match(styleSummary, /Style Summary/);
    assert.match(activeStage, /keywords/);
    const generatedContext = [workBrief, canonSummary, styleSummary, activeStage];
    for (const context of generatedContext) {
      assert.doesNotMatch(context, /\.pineapple(?!pen)/);
    }
    assert.match(generatedContext.join("\n"), /\.pineapplepen/);

    const projectJson = JSON.parse(
      await readFile(join(vault.root, ".pineapplepen", "project.json"), "utf8"),
    );
    assert.equal(projectJson.work_id, "silver-gate");
    assert.equal(projectJson.title, "Silver Gate");
    assert.deepEqual(projectJson.enabled_platforms, ["codex", "claude"]);

    const activeSkill = JSON.parse(
      await readFile(join(vault.root, ".pineapplepen", "state", "active-skill.json"), "utf8"),
    );
    const lastValidation = JSON.parse(
      await readFile(join(vault.root, ".pineapplepen", "state", "last-validation.json"), "utf8"),
    );
    assert.equal(activeSkill.active_stage, "keywords");
    assert.equal(activeSkill.active_skill, null);
    assert.equal(lastValidation.status, "not_run");
    await assert.rejects(() => stat(join(vault.root, ".pineapple")), /ENOENT/);

    for (const contextFile of ["AGENTS.md", "CODEX.md", "CLAUDE.md"]) {
      const context = await readFile(join(vault.root, contextFile), "utf8");
      assert.match(context, /PineapplePen/);
      assert.match(context, /silver-gate/);
      assert.doesNotMatch(context, /\.pineapple\//);
    }

    const skillRunLog = await readFile(
      join(vault.root, ".pineapplepen", "skill-runs.jsonl"),
      "utf8",
    );
    const skillRunEntries = skillRunLog
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));
    assert.equal(skillRunEntries.length, 1);
    assert.equal(skillRunEntries[0].skill, "add-work");
    assert.equal(skillRunEntries[0].platform, "codex");
    assert.equal(skillRunEntries[0].agent_role, "concept-interviewer");
    assert.equal(skillRunEntries[0].input_summary, "confirmed keywords and first character");
    assert.deepEqual(skillRunEntries[0].changed_paths, [
      "00_project/01_keywords.md",
      "10_ontology/characters/arin.md",
    ]);
    assert.equal(skillRunEntries[0].validation_status, "passed");
    assert.equal(skillRunEntries[0].follow_up, "continue to concept");
    assert.equal(typeof skillRunEntries[0].timestamp, "string");
    assert.doesNotThrow(() => new Date(skillRunEntries[0].timestamp).toISOString());

    const creationState = JSON.parse(
      await readFile(join(vault.root, ".pineapplepen", "creation-state.json"), "utf8"),
    );
    assert.equal(creationState.stages.keywords.status, "confirmed");
    assert.equal(creationState.stages.keywords.confirmed_text, "gate, winter, oath");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
