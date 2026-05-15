export type PipelineStageId =
  | "keywords"
  | "concept"
  | "premise"
  | "logline"
  | "short-synopsis"
  | "synopsis";

export type RelationStatus = "confirmed" | "inferred" | "needs-review";

export type OntologyNodeType =
  | "work"
  | "character"
  | "world"
  | "place"
  | "event"
  | "rule"
  | "institution"
  | "artifact"
  | "style"
  | "story-unit";

export interface FrontmatterValueObject {
  [key: string]: FrontmatterValue;
}

export type FrontmatterValue =
  | string
  | number
  | boolean
  | null
  | string[]
  | FrontmatterValueObject
  | FrontmatterValueObject[];

export type Frontmatter = Record<string, FrontmatterValue>;

export interface MarkdownDocument {
  frontmatter: Frontmatter;
  body: string;
}

export interface RelationRecord {
  source?: string;
  target: string;
  relation: string;
  status: RelationStatus;
  evidence?: string;
  source_file?: string;
  updated_at?: string;
}

export interface GraphNode {
  id: string;
  type: OntologyNodeType | string;
  label: string;
  source_file: string;
  tags: string[];
}

export interface GraphEdge {
  source: string;
  target: string;
  relation: string;
  status: RelationStatus;
  source_file: string;
  evidence?: string;
}

export interface GraphIndex {
  schema_version: 1;
  nodes: GraphNode[];
  edges: GraphEdge[];
}
