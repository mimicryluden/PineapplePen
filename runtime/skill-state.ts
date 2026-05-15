import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import {
  createInitialPipelineState,
  PIPELINE_STAGES,
  STAGE_FILES,
  type CreationPipelineState,
  type StageStatus,
} from "./question-pipeline.js";
import type { PipelineStageId } from "./types.js";
import type { WorkPlatform } from "./platform-adapters/codex.js";

const PIPELINE_STATE_PATH = [".pineapplepen", "creation-state.json"] as const;
const SKILL_RUN_LOG_PATH = [".pineapplepen", "skill-runs.jsonl"] as const;

export interface SkillRunLogInput {
  skill: string;
  platform: WorkPlatform;
  agent_role: string;
  input_summary: string;
  changed_paths: string[];
  validation_status: "passed" | "failed" | "not_run";
  follow_up?: string;
}

export async function readPipelineState(vaultRoot: string): Promise<CreationPipelineState> {
  const statePath = join(vaultRoot, ...PIPELINE_STATE_PATH);

  try {
    const parsedState: unknown = JSON.parse(await readFile(statePath, "utf8"));
    assertCreationPipelineState(parsedState);
    return parsedState;
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      const state = createInitialPipelineState();
      await writePipelineState(vaultRoot, state);
      return state;
    }

    if (error instanceof SyntaxError) {
      throw new Error(`Invalid creation pipeline state: malformed JSON`, { cause: error });
    }

    throw error;
  }
}

export async function writePipelineState(
  vaultRoot: string,
  state: CreationPipelineState,
): Promise<void> {
  assertCreationPipelineState(state);
  const stateDirectory = join(vaultRoot, ".pineapplepen");
  await mkdir(stateDirectory, { recursive: true });
  await writeFile(
    join(vaultRoot, ...PIPELINE_STATE_PATH),
    `${JSON.stringify(state, null, 2)}\n`,
    "utf8",
  );
}

export async function appendSkillRunLog(
  vaultRoot: string,
  input: SkillRunLogInput,
): Promise<void> {
  const logDirectory = join(vaultRoot, ".pineapplepen");
  await mkdir(logDirectory, { recursive: true });
  await appendFile(
    join(vaultRoot, ...SKILL_RUN_LOG_PATH),
    `${JSON.stringify({ ...input, timestamp: new Date().toISOString() })}\n`,
    "utf8",
  );
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function assertCreationPipelineState(state: unknown): asserts state is CreationPipelineState {
  if (!isRecord(state)) {
    throwInvalidPipelineState("state must be an object");
  }

  assertExactKeys(state, ["schema_version", "stages"], "state");

  if (state.schema_version !== 1) {
    throwInvalidPipelineState("schema_version must be 1");
  }

  if (!isRecord(state.stages)) {
    throwInvalidPipelineState("stages must be an object");
  }

  assertExactKeys(state.stages, PIPELINE_STAGES, "stages");

  const activeStages: PipelineStageId[] = [];
  const stageStatuses = new Map<PipelineStageId, StageStatus>();
  let confirmedStages = 0;

  for (const stageId of PIPELINE_STAGES) {
    const stage = state.stages[stageId];
    if (!isRecord(stage)) {
      throwInvalidPipelineState(`${stageId} stage must be an object`);
    }

    assertExactKeys(stage, ["id", "status", "artifact_path"], stageId, ["confirmed_text"]);

    if (stage.id !== stageId) {
      throwInvalidPipelineState(`${stageId} stage id must match its key`);
    }

    if (!isStageStatus(stage.status)) {
      throwInvalidPipelineState(`${stageId} stage status is invalid`);
    }

    if (stage.status === "active") {
      activeStages.push(stageId);
    }

    stageStatuses.set(stageId, stage.status);

    if (stage.status === "confirmed") {
      confirmedStages += 1;
    }

    if (stage.artifact_path !== STAGE_FILES[stageId]) {
      throwInvalidPipelineState(`${stageId} artifact_path must match the pipeline artifact`);
    }

    if (stage.status === "confirmed") {
      if (typeof stage.confirmed_text !== "string" || stage.confirmed_text.trim() === "") {
        throwInvalidPipelineState(
          `${stageId} confirmed_text must be a non-empty string when confirmed`,
        );
      }
    } else if ("confirmed_text" in stage) {
      throwInvalidPipelineState(`${stageId} confirmed_text is only valid when confirmed`);
    }
  }

  if (activeStages.length > 1) {
    throwInvalidPipelineState("only one stage can be active");
  }

  if (activeStages.length === 0 && confirmedStages !== PIPELINE_STAGES.length) {
    throwInvalidPipelineState("one stage must be active before the terminal state");
  }

  if (activeStages.length === 1) {
    const activeIndex = PIPELINE_STAGES.indexOf(activeStages[0] as PipelineStageId);

    for (const [stageIndex, stageId] of PIPELINE_STAGES.entries()) {
      const expectedStatus =
        stageIndex < activeIndex ? "confirmed" : stageIndex === activeIndex ? "active" : "pending";

      if (stageStatuses.get(stageId) !== expectedStatus) {
        throwInvalidPipelineState(`${stageId} stage status is out of order`);
      }
    }
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStageStatus(value: unknown): value is "pending" | "active" | "confirmed" {
  return value === "pending" || value === "active" || value === "confirmed";
}

function assertExactKeys(
  value: Record<string, unknown>,
  requiredKeys: readonly string[],
  label: string,
  optionalKeys: readonly string[] = [],
): void {
  const allowedKeys = new Set([...requiredKeys, ...optionalKeys]);
  const keys = Object.keys(value);
  const missingKeys = requiredKeys.filter((key) => !(key in value));
  const extraKeys = keys.filter((key) => !allowedKeys.has(key));

  if (missingKeys.length > 0 || extraKeys.length > 0) {
    throwInvalidPipelineState(`${label} keys are invalid`);
  }
}

function throwInvalidPipelineState(reason: string): never {
  throw new Error(`Invalid creation pipeline state: ${reason}`);
}
