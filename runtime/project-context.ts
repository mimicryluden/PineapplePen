import type { WorkContextInput } from "./platform-adapters/codex.js";

export function formatMarkdownData(value: string): string {
  return value
    .replaceAll("\\", "\\\\")
    .replace(/[<>&]/g, (character) => {
      switch (character) {
        case "<":
          return "&lt;";
        case ">":
          return "&gt;";
        case "&":
          return "&amp;";
        default:
          return character;
      }
    })
    .replace(/([`*_{}\[\]()#+\-.!|>])/g, "\\$1");
}

export function renderWorkBrief(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# PineapplePen Work Brief

Work id: ${input.workId}
Title: ${title}

This is a PineapplePen fiction work stored in this isolated Obsidian vault.

Markdown files are source of truth. JSON files under .pineapplepen are derived indexes, state, or runtime artifacts.
`;
}

export function renderCanonSummary(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# PineapplePen Canon Summary

Work id: ${input.workId}
Title: ${title}

- The title above identifies the active work for this vault.
- Canon statements should be concise, affirmative, and backed by Markdown in this vault.
`;
}

export function renderStyleSummary(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# PineapplePen Style Summary

Work id: ${input.workId}
Title: ${title}

- Style references belong under 20_style/references.
- Summaries should stay short and point to source Markdown when detail grows.
`;
}

export function renderActiveStage(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# PineapplePen Active Stage

Work id: ${input.workId}
Title: ${title}

active_stage: keywords

The current PineapplePen stage is keywords. Capture source keywords in Markdown before deriving concept, premise, logline, synopsis, arcs, scenes, or drafts.
`;
}
