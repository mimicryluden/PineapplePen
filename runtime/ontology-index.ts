import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { extname, join, relative, sep } from "node:path";
import { parseMarkdown } from "./frontmatter.js";
import type { GraphEdge, GraphIndex, GraphNode, RelationRecord, RelationStatus } from "./types.js";

export interface SearchEntry {
  id: string;
  title: string;
  type: string;
  source_file: string;
  tags: string[];
  text: string;
}

export interface SearchIndex {
  schema_version: 1;
  entries: SearchEntry[];
}

export type BacklinkIndex = Record<string, string[]>;

export interface RebuiltIndexes {
  graph: GraphIndex;
  search: SearchIndex;
  backlinks: BacklinkIndex;
}

const IGNORED_DIRECTORIES = new Set([".git", "node_modules", ".pineapplepen"]);
const VALID_RELATION_STATUSES = new Set<RelationStatus>([
  "confirmed",
  "inferred",
  "needs-review",
]);

export async function rebuildIndexes(vaultRoot: string): Promise<RebuiltIndexes> {
  const files = await listMarkdownFiles(vaultRoot);
  const nodes: GraphNode[] = [];
  const edges: GraphEdge[] = [];
  const entries: SearchEntry[] = [];
  const backlinkSources = new Map<string, Set<string>>();

  for (const file of files) {
    const sourceFile = toPosix(relative(vaultRoot, file));
    const doc = parseMarkdown(await readFile(file, "utf8"));
    const id = stringValue(doc.frontmatter.id);
    const type = stringValue(doc.frontmatter.type);

    if (id === "" || type === "") {
      continue;
    }

    const label = stringValue(doc.frontmatter.name) || headingTitle(doc.body) || id;
    const tags = tagValues(doc.frontmatter.tags);

    nodes.push({ id, type, label, source_file: sourceFile, tags });

    for (const relation of relationValues(doc.frontmatter.relations)) {
      const edge: GraphEdge = {
        source: id,
        target: relation.target,
        relation: relation.relation,
        status: relation.status,
        source_file: sourceFile,
      };

      if (relation.evidence !== undefined) {
        edge.evidence = relation.evidence;
      }

      edges.push(edge);
    }

    entries.push({
      id,
      title: label,
      type,
      source_file: sourceFile,
      tags,
      text: searchText(doc.body),
    });

    for (const link of wikilinks(doc.body)) {
      const sources = backlinkSources.get(link) ?? new Set<string>();
      sources.add(sourceFile);
      backlinkSources.set(link, sources);
    }
  }

  nodes.sort(compareNodes);
  edges.sort(compareEdges);
  entries.sort(compareSearchEntries);

  const graph: GraphIndex = { schema_version: 1, nodes, edges };
  const search: SearchIndex = { schema_version: 1, entries };
  const backlinks = sortedBacklinks(backlinkSources);
  const indexDir = join(vaultRoot, ".pineapplepen", "index");

  await mkdir(indexDir, { recursive: true });
  await writeJson(join(indexDir, "graph.json"), graph);
  await writeJson(join(indexDir, "search.json"), search);
  await writeJson(join(indexDir, "backlinks.json"), backlinks);

  return { graph, search, backlinks };
}

async function listMarkdownFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  const entries = await readdir(root, { withFileTypes: true });

  for (const entry of entries) {
    const path = join(root, entry.name);

    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) {
        files.push(...await listMarkdownFiles(path));
      }
      continue;
    }

    if (entry.isFile() && extname(entry.name).toLowerCase() === ".md") {
      files.push(path);
    }
  }

  return files.sort((left, right) => toPosix(left).localeCompare(toPosix(right)));
}

function relationValues(value: unknown): RelationRecord[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((item): item is RelationRecord => {
    if (typeof item !== "object" || item === null || Array.isArray(item)) {
      return false;
    }

    const record = item as Record<string, unknown>;
    return (
      typeof record.target === "string"
      && typeof record.relation === "string"
      && typeof record.status === "string"
      && VALID_RELATION_STATUSES.has(record.status as RelationStatus)
      && (record.evidence === undefined || typeof record.evidence === "string")
    );
  });
}

function stringValue(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function tagValues(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((tag): tag is string => typeof tag === "string");
}

function headingTitle(body: string): string {
  return /^#\s+(.+)$/m.exec(body)?.[1]?.trim() ?? "";
}

function searchText(body: string): string {
  return body
    .replace(/^#{1,6}\s+.*$/gm, "")
    .replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_match, target: string, alias?: string) => alias ?? target)
    .replace(/[ \t]+$/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
    .slice(0, 500);
}

function wikilinks(body: string): string[] {
  return [...body.matchAll(/\[\[([^\]|]+)(?:\|[^\]]+)?\]\]/g)]
    .map((match) => match[1]?.trim() ?? "")
    .filter(Boolean)
    .sort((left, right) => left.localeCompare(right));
}

function sortedBacklinks(sourceMap: Map<string, Set<string>>): BacklinkIndex {
  const backlinks: BacklinkIndex = {};
  const targets = [...sourceMap.keys()].sort((left, right) => left.localeCompare(right));

  for (const target of targets) {
    backlinks[target] = [...(sourceMap.get(target) ?? [])].sort((left, right) =>
      left.localeCompare(right),
    );
  }

  return backlinks;
}

function compareNodes(left: GraphNode, right: GraphNode): number {
  return (
    left.id.localeCompare(right.id)
    || left.source_file.localeCompare(right.source_file)
  );
}

function compareEdges(left: GraphEdge, right: GraphEdge): number {
  return (
    left.source.localeCompare(right.source)
    || left.target.localeCompare(right.target)
    || left.relation.localeCompare(right.relation)
    || left.status.localeCompare(right.status)
    || left.source_file.localeCompare(right.source_file)
  );
}

function compareSearchEntries(left: SearchEntry, right: SearchEntry): number {
  return (
    left.id.localeCompare(right.id)
    || left.source_file.localeCompare(right.source_file)
  );
}

function toPosix(path: string): string {
  return path.split(sep).join("/");
}

async function writeJson(path: string, value: unknown): Promise<void> {
  await writeFile(path, `${JSON.stringify(value, null, 2)}\n`);
}
