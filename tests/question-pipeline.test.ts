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
  assert.throws(
    () => confirmStage(state, "premise", "A guard protects a secret gate."),
    /not active/,
  );
});

test("rejects confirmation when multiple stages are active", () => {
  const state = createInitialPipelineState();
  state.stages.premise = {
    ...state.stages.premise,
    status: "active",
  };

  assert.throws(
    () => confirmStage(state, "premise", "A guard protects a secret gate."),
    /not active/,
  );
});

test("rejects confirmation when no pre-terminal stage is active", () => {
  const state = createInitialPipelineState();
  for (const stage of Object.values(state.stages)) {
    stage.status = "pending";
  }

  assert.throws(
    () => confirmStage(state, "keywords", "memory, gate, winter"),
    /not active/,
  );
});

test("confirming a stage does not mutate the original state", () => {
  const state = createInitialPipelineState();
  const next = confirmStage(state, "keywords", "memory, gate, winter");

  assert.equal(state.stages.keywords.status, "active");
  assert.equal(state.stages.keywords.confirmed_text, undefined);
  assert.equal(state.stages.concept.status, "pending");
  assert.notEqual(next, state);
  assert.notEqual(next.stages.keywords, state.stages.keywords);
});

test("confirming synopsis completes the pipeline with no active stage", () => {
  let state = createInitialPipelineState();
  state = confirmStage(state, "keywords", "memory, gate, winter");
  state = confirmStage(state, "concept", "A winter gate remembers its guards.");
  state = confirmStage(state, "premise", "A guard protects a secret gate.");
  state = confirmStage(state, "logline", "A guard must choose between memory and duty.");
  state = confirmStage(state, "short-synopsis", "The guard uncovers why the gate remembers.");
  state = confirmStage(state, "synopsis", "The guard opens the gate and releases winter.");

  assert.equal(state.stages.synopsis.status, "confirmed");
  assert.equal(getCurrentStage(state), null);
});
