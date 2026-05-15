import type { PipelineStageId } from "./types.js";

export { type PipelineStageId } from "./types.js";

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

  return {
    schema_version: 1,
    stages,
  };
}

export function getCurrentStage(state: CreationPipelineState): PipelineStageId | null {
  return PIPELINE_STAGES.find((stage) => state.stages[stage].status === "active") ?? null;
}

export function confirmStage(
  state: CreationPipelineState,
  stage: PipelineStageId,
  confirmedText: string,
): CreationPipelineState {
  const activeStages = PIPELINE_STAGES.filter((stageId) => state.stages[stageId].status === "active");
  if (activeStages.length !== 1 || activeStages[0] !== stage) {
    throw new Error(`Stage ${stage} is not active`);
  }

  const nextStage = PIPELINE_STAGES[PIPELINE_STAGES.indexOf(stage) + 1];
  const stages = Object.fromEntries(
    PIPELINE_STAGES.map((stageId) => {
      const current = state.stages[stageId];
      if (stageId === stage) {
        return [
          stageId,
          {
            ...current,
            status: "confirmed",
            confirmed_text: confirmedText,
          },
        ];
      }

      if (stageId === nextStage) {
        return [
          stageId,
          {
            ...current,
            status: "active",
          },
        ];
      }

      return [stageId, { ...current }];
    }),
  ) as Record<PipelineStageId, PipelineStageState>;

  return {
    schema_version: state.schema_version,
    stages,
  };
}
