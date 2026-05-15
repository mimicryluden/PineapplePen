import type { WorkContextInput } from "./codex.js";
import { formatMarkdownData } from "../project-context.js";

export function renderClaudeMd(input: WorkContextInput): string {
  const title = formatMarkdownData(input.title);

  return `# Claude Context

Work id: ${input.workId}
Title: ${title}

This is an isolated PineapplePen Obsidian vault for the work named above. Markdown files are source of truth. JSON under .pineapplepen is derived index, state, or runtime data.

Use PineapplePen skills to move fiction work through keywords, concept, premise, logline, synopsis, arcs, scenes, and drafts. Keep canon statements concise and affirmative. Prefer .pineapplepen/context/work-brief.md, .pineapplepen/context/canon-summary.md, .pineapplepen/context/style-summary.md, and .pineapplepen/context/active-stage.md for compact project context.

Do not use a standalone PineapplePen CLI.
`;
}
