import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { createWorkVault } from "../runtime/vault-ops.js";
import { appendSkillRunLog, readPipelineState, writePipelineState } from "../runtime/skill-state.js";
import {
  createInitialPipelineState,
  confirmStage,
  type CreationPipelineState,
} from "../runtime/question-pipeline.js";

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
    const log = await readFile(join(vault.root, ".pineapplepen", "skill-runs.jsonl"), "utf8");
    const entry = JSON.parse(log.trim());
    assert.equal(entry.skill, "add-work");
    assert.equal(entry.validation_status, "passed");
    assert.ok(entry.timestamp);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("readPipelineState creates and returns initial state when creation-state.json is missing", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-state-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["codex"],
    });
    const statePath = join(vault.root, ".pineapplepen", "creation-state.json");
    await unlink(statePath);
    const state = await readPipelineState(vault.root);
    const saved = JSON.parse(await readFile(statePath, "utf8"));

    assert.equal(state.stages.keywords.status, "active");
    assert.equal(state.stages.concept.status, "pending");
    assert.deepEqual(saved, state);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("appendSkillRunLog appends multiple jsonl entries without truncating previous entries", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-state-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["codex"],
    });
    await appendSkillRunLog(vault.root, {
      skill: "add-work",
      platform: "codex",
      agent_role: "keywords-interviewer",
      input_summary: "captured keywords",
      changed_paths: ["00_project/01_keywords.md"],
      validation_status: "passed",
    });
    await appendSkillRunLog(vault.root, {
      skill: "add-work",
      platform: "codex",
      agent_role: "concept-interviewer",
      input_summary: "drafted concept",
      changed_paths: ["00_project/02_concept.md"],
      validation_status: "passed",
      follow_up: "continue to premise",
    });

    const log = await readFile(join(vault.root, ".pineapplepen", "skill-runs.jsonl"), "utf8");
    const entries = log
      .trim()
      .split("\n")
      .map((line) => JSON.parse(line));

    assert.equal(entries.length, 2);
    assert.equal(entries[0].agent_role, "keywords-interviewer");
    assert.equal(entries[1].agent_role, "concept-interviewer");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("readPipelineState rejects malformed state object shape", async () => {
  await withPipelineState("not-an-object", async (vaultRoot) => {
    await assert.rejects(
      readPipelineState(vaultRoot),
      /Invalid creation pipeline state/,
    );
  });
});

test("readPipelineState rejects malformed JSON", async () => {
  await withRawPipelineState("{ invalid json", async (vaultRoot) => {
    await assert.rejects(
      readPipelineState(vaultRoot),
      /malformed JSON/,
    );
  });
});

test("readPipelineState rejects a missing stage", async () => {
  const state = createInitialPipelineState();
  const { synopsis: _synopsis, ...stages } = state.stages;

  await withPipelineState({ ...state, stages }, async (vaultRoot) => {
    await assert.rejects(
      readPipelineState(vaultRoot),
      /Invalid creation pipeline state/,
    );
  });
});

test("readPipelineState rejects an extra stage", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        extra: {
          id: "extra",
          status: "pending",
          artifact_path: "00_project/extra.md",
        },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects a mismatched stage id", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        keywords: { ...state.stages.keywords, id: "concept" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects an invalid stage status", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        keywords: { ...state.stages.keywords, status: "done" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects multiple active stages", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        concept: { ...state.stages.concept, status: "active" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects zero active stages before terminal state", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        keywords: {
          ...state.stages.keywords,
          status: "confirmed",
          confirmed_text: "gate, winter, oath",
        },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects pending earlier stage before later active stage", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        keywords: { ...state.stages.keywords, status: "pending" },
        concept: { ...state.stages.concept, status: "active" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects confirmed later stage after earlier active stage", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        concept: { ...state.stages.concept, status: "confirmed" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /Invalid creation pipeline state/,
      );
    },
  );
});

test("readPipelineState rejects confirmed stage missing confirmed text", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        keywords: { ...state.stages.keywords, status: "confirmed" },
        concept: { ...state.stages.concept, status: "active" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /confirmed_text must be a non-empty string/,
      );
    },
  );
});

test("readPipelineState rejects confirmed stage empty or whitespace confirmed text", async () => {
  for (const confirmedText of ["", "   "]) {
    const state = createInitialPipelineState();

    await withPipelineState(
      {
        ...state,
        stages: {
          ...state.stages,
          keywords: {
            ...state.stages.keywords,
            status: "confirmed",
            confirmed_text: confirmedText,
          },
          concept: { ...state.stages.concept, status: "active" },
        },
      },
      async (vaultRoot) => {
        await assert.rejects(
          readPipelineState(vaultRoot),
          /confirmed_text must be a non-empty string/,
        );
      },
    );
  }
});

test("readPipelineState rejects confirmed text on active or pending stages", async () => {
  for (const stageId of ["keywords", "concept"] as const) {
    const state = createInitialPipelineState();

    await withPipelineState(
      {
        ...state,
        stages: {
          ...state.stages,
          [stageId]: { ...state.stages[stageId], confirmed_text: "not confirmed" },
        },
      },
      async (vaultRoot) => {
        await assert.rejects(
          readPipelineState(vaultRoot),
          /confirmed_text is only valid when confirmed/,
        );
      },
    );
  }
});

test("readPipelineState accepts terminal all-confirmed state", async () => {
  let state = createInitialPipelineState();
  state = confirmStage(state, "keywords", "gate, winter, oath");
  state = confirmStage(state, "concept", "A guarded promise changes hands.");
  state = confirmStage(state, "premise", "A witness must choose between safety and truth.");
  state = confirmStage(state, "logline", "A courier risks exile to keep a promise.");
  state = confirmStage(state, "short-synopsis", "The oath draws old rivals together.");
  state = confirmStage(state, "synopsis", "The gate opens after the final vow is kept.");

  await withPipelineState(state, async (vaultRoot) => {
    const readBack = await readPipelineState(vaultRoot);
    assert.deepEqual(readBack, state);
  });
});

test("readPipelineState rejects non-string confirmed text", async () => {
  const state = createInitialPipelineState();

  await withPipelineState(
    {
      ...state,
      stages: {
        ...state.stages,
        keywords: { ...state.stages.keywords, status: "confirmed", confirmed_text: 123 },
        concept: { ...state.stages.concept, status: "active" },
      },
    },
    async (vaultRoot) => {
      await assert.rejects(
        readPipelineState(vaultRoot),
        /confirmed_text must be a non-empty string/,
      );
    },
  );
});

test("readPipelineState rejects traversal and absolute artifact paths", async () => {
  for (const artifactPath of ["../outside.md", "C:/outside.md"]) {
    const state = createInitialPipelineState();

    await withPipelineState(
      {
        ...state,
        stages: {
          ...state.stages,
          keywords: { ...state.stages.keywords, artifact_path: artifactPath },
        },
      },
      async (vaultRoot) => {
        await assert.rejects(
          readPipelineState(vaultRoot),
          /Invalid creation pipeline state/,
        );
      },
    );
  }
});

test("writePipelineState rejects invalid state before persisting", async () => {
  const state = createInitialPipelineState();

  await withTempVault(async (vaultRoot) => {
    await assert.rejects(
      writePipelineState(vaultRoot, {
        ...state,
        stages: {
          ...state.stages,
          keywords: { ...state.stages.keywords, artifact_path: "../outside.md" },
        },
      } as CreationPipelineState),
      /Invalid creation pipeline state/,
    );
  });
});

async function withPipelineState(
  state: unknown,
  callback: (vaultRoot: string) => Promise<void>,
): Promise<void> {
  await withTempVault(async (vaultRoot) => {
    await writeFile(
      join(vaultRoot, ".pineapplepen", "creation-state.json"),
      `${JSON.stringify(state, null, 2)}\n`,
      "utf8",
    );
    await callback(vaultRoot);
  });
}

async function withRawPipelineState(
  state: string,
  callback: (vaultRoot: string) => Promise<void>,
): Promise<void> {
  await withTempVault(async (vaultRoot) => {
    await writeFile(join(vaultRoot, ".pineapplepen", "creation-state.json"), state, "utf8");
    await callback(vaultRoot);
  });
}

async function withTempVault(callback: (vaultRoot: string) => Promise<void>): Promise<void> {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-state-"));
  try {
    const vault = await createWorkVault({
      projectsRoot: join(root, "projects"),
      workId: "silver-gate",
      title: "Silver Gate",
      platforms: ["codex"],
    });
    await callback(vault.root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}
