import { formatMarkdownData } from "../project-context.js";

export type WorkPlatform = "codex" | "claude";

export interface WorkContextInput {
  workId: string;
  title: string;
  platforms: WorkPlatform[];
}

export function renderAgentsMd(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# PineapplePen Work Context

Work id: ${input.workId}
Title: ${title}

This vault is the project-local source of truth for the work named above. Markdown files are canonical; JSON files under .pineapplepen are derived indexes, state, or runtime artifacts.

Use PineapplePen skills to develop fiction from keywords through concept, premise, logline, synopsis, arcs, scenes, and drafts. Keep canon statements concise and affirmative. Update long-lived context in .pineapplepen/context/work-brief.md, .pineapplepen/context/canon-summary.md, .pineapplepen/context/style-summary.md, and .pineapplepen/context/active-stage.md.

Do not use a standalone PineapplePen CLI.
`;
}

export function renderCodexMd(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# Codex Context

Work id: ${input.workId}
Title: ${title}

You are working inside an isolated PineapplePen Obsidian vault for the work named above. Markdown is source of truth. Treat .pineapplepen/project.json, .pineapplepen/state, and .pineapplepen/index as derived or runtime artifacts.

Use PineapplePen skills for fiction workflow stages and keep generated canon short, affirmative, and evidence-backed by vault Markdown. Read .pineapplepen/context/work-brief.md, .pineapplepen/context/canon-summary.md, .pineapplepen/context/style-summary.md, and .pineapplepen/context/active-stage.md before making story changes.

Do not use a standalone PineapplePen CLI.
`;
}
