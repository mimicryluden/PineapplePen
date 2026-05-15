import { lstat, mkdir, realpath, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import {
  assertSafeWorkId,
  assertValidTitle,
  isPathInside,
  resolveInside,
} from "./path-safety.js";
import {
  type WorkContextInput,
  type WorkPlatform,
  renderAgentsMd,
  renderCodexMd,
} from "./platform-adapters/codex.js";
import { renderClaudeMd } from "./platform-adapters/claude.js";
import {
  renderActiveStage,
  renderCanonSummary,
  renderStyleSummary,
  renderWorkBrief,
} from "./project-context.js";
import { createInitialPipelineState } from "./question-pipeline.js";

const VAULT_DIRECTORIES = [
  ".obsidian",
  ".pineapplepen/context",
  ".pineapplepen/state",
  ".pineapplepen/index",
  ".pineapplepen/sessions",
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
] as const;

export interface CreateWorkVaultInput {
  projectsRoot: string;
  workId: string;
  title: string;
  platforms: WorkPlatform[];
}

export interface CreatedWorkVault {
  workId: string;
  root: string;
}

export async function createWorkVault(input: CreateWorkVaultInput): Promise<CreatedWorkVault> {
  const workId = assertSafeWorkId(input.workId);
  const title = assertValidTitle(input.title);
  const projectsRoot = resolve(input.projectsRoot);
  const root = resolveInside(projectsRoot, workId);
  const context: WorkContextInput = {
    workId,
    title,
    platforms: input.platforms,
  };

  await assertVaultTargetDoesNotExist(root);
  await mkdir(projectsRoot, { recursive: true });

  const realProjectsRoot = await realpath(projectsRoot);
  await mkdir(root);

  const realRoot = await realpath(root);
  if (!isPathInside(realProjectsRoot, realRoot)) {
    throw new Error("Created work vault escapes projects root");
  }

  await Promise.all(
    VAULT_DIRECTORIES.map((directory) => mkdir(join(root, directory), { recursive: true })),
  );

  await Promise.all([
    writeFile(join(root, "AGENTS.md"), renderAgentsMd(context), "utf8"),
    writeFile(join(root, "CLAUDE.md"), renderClaudeMd(context), "utf8"),
    writeFile(join(root, "CODEX.md"), renderCodexMd(context), "utf8"),
    writeFile(
      join(root, ".pineapplepen", "context", "work-brief.md"),
      renderWorkBrief(context),
      "utf8",
    ),
    writeFile(
      join(root, ".pineapplepen", "context", "canon-summary.md"),
      renderCanonSummary(context),
      "utf8",
    ),
    writeFile(
      join(root, ".pineapplepen", "context", "style-summary.md"),
      renderStyleSummary(context),
      "utf8",
    ),
    writeFile(
      join(root, ".pineapplepen", "context", "active-stage.md"),
      renderActiveStage(context),
      "utf8",
    ),
    writeFile(join(root, ".pineapplepen", "project.json"), renderProjectJson(context), "utf8"),
    writeFile(
      join(root, ".pineapplepen", "state", "active-skill.json"),
      `${JSON.stringify({ active_stage: "keywords", active_skill: null }, null, 2)}\n`,
      "utf8",
    ),
    writeFile(
      join(root, ".pineapplepen", "state", "last-validation.json"),
      `${JSON.stringify({ status: "not_run", checked_at: null }, null, 2)}\n`,
      "utf8",
    ),
    writeFile(
      join(root, ".pineapplepen", "creation-state.json"),
      `${JSON.stringify(createInitialPipelineState(), null, 2)}\n`,
      "utf8",
    ),
    writeFile(join(root, ".pineapplepen", "skill-runs.jsonl"), "", "utf8"),
    writeFile(join(root, ".pineapplepen", "sessions", ".gitkeep"), "", "utf8"),
  ]);

  return { workId, root };
}

async function assertVaultTargetDoesNotExist(root: string): Promise<void> {
  try {
    await lstat(root);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      return;
    }

    throw error;
  }

  throw new Error("Work vault already exists");
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function renderProjectJson(input: WorkContextInput): string {
  return `${JSON.stringify(
    {
      schema_version: 1,
      work_id: input.workId,
      title: input.title,
      active_stage: "keywords",
      enabled_platforms: input.platforms,
      local_skill_overrides: [],
      index_version: 1,
    },
    null,
    2,
  )}\n`;
}
