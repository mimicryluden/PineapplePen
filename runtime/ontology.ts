import { serializeMarkdown } from "./frontmatter.js";
import { validateCanonBody } from "./rule-checks.js";
import type {
  Frontmatter,
  FrontmatterValueObject,
  OntologyNodeType,
  RelationStatus,
  RelationRecord,
} from "./types.js";

export interface CharacterEntryInput {
  id: string;
  name: string;
  tags: string[];
  facts: string[];
  relations: RelationRecord[];
}

export interface WorldEntryInput {
  id: string;
  type: Exclude<OntologyNodeType, "character" | "work" | "style" | "story-unit">;
  name: string;
  tags: string[];
  facts: string[];
  relations: RelationRecord[];
}

interface OntologyEntryInput extends CharacterEntryInput {
  type: OntologyNodeType;
}

const SAFE_ID_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;
const ID_REQUIRES_LETTER_PATTERN = /[a-z]/;
const SAFE_TAG_PATTERN = /^[a-z0-9][a-z0-9_-]*$/;
const CONTROL_CHARACTER_PATTERN = /[\u0000-\u001F\u007F]/;
const YAML_KEY_PATTERN = /^[A-Za-z0-9_-]+:\s+\S/;
const MARKDOWN_HEADING_PATTERN = /^#{1,6}\s/;
const YAML_COERCIBLE_SCALAR_PATTERN =
  /^(?:true|false|yes|no|on|off|y|n|null|~|[-+]?(?:\d+|\d*\.\d+)(?:[eE][-+]?\d+)?|\[[\s\S]*\]|\{[\s\S]*\})$/i;
const VALID_RELATION_STATUSES = new Set<RelationStatus>(["confirmed", "inferred", "needs-review"]);
const VALID_WORLD_ENTRY_TYPES = new Set<WorldEntryInput["type"]>([
  "world",
  "place",
  "event",
  "rule",
  "institution",
  "artifact",
]);

export function renderCharacterEntry(input: CharacterEntryInput): string {
  return renderOntologyEntry({
    ...input,
    type: "character",
  });
}

export function renderWorldEntry(input: WorldEntryInput): string {
  validateWorldEntryType(input.type);
  return renderOntologyEntry(input);
}

function renderOntologyEntry(input: OntologyEntryInput): string {
  const facts = input.facts.map((fact) => fact.trim()).filter(Boolean);
  validateSafeId("id", input.id);
  validateScalar("id", input.id);
  validateScalar("name", input.name);
  input.tags.forEach((tag, index) => {
    validateScalar(`tags[${index}]`, tag);
    validateSafeTag(`tags[${index}]`, tag);
  });
  facts.forEach((fact, index) => validateFact(`facts[${index}]`, fact));
  input.relations.forEach(validateRelation);

  const body = `# ${input.name}\n\n${facts.join("\n")}\n`;
  const check = validateCanonBody(body);

  if (!check.ok) {
    throw new Error(
      `Canon body failed rule checks: ${check.violations.map((violation) => violation.kind).join(", ")}`,
    );
  }

  const frontmatter: Frontmatter = {
    id: input.id,
    type: input.type,
    name: input.name,
    status: "confirmed",
    tags: input.tags,
    relations: input.relations.map(toFrontmatterRelation),
  };

  return serializeMarkdown(frontmatter, body);
}

function validateRelation(relation: RelationRecord, index: number): void {
  validateSafeId(`relations[${index}].target`, relation.target);
  validateRelationField(`relations[${index}].target`, relation.target);
  validateRelationField(`relations[${index}].relation`, relation.relation);
  validateRelationField(`relations[${index}].status`, relation.status);

  if (!VALID_RELATION_STATUSES.has(relation.status)) {
    throw new Error(`Unsafe ontology relation status: relations[${index}].status`);
  }

  if (relation.source !== undefined) {
    validateSafeId(`relations[${index}].source`, relation.source);
    validateRelationField(`relations[${index}].source`, relation.source);
  }

  validateOptionalRelationField(`relations[${index}].evidence`, relation.evidence);
  validateOptionalRelationField(`relations[${index}].source_file`, relation.source_file);
  validateOptionalRelationField(`relations[${index}].updated_at`, relation.updated_at);
}

function toFrontmatterRelation(relation: RelationRecord): FrontmatterValueObject {
  const value: FrontmatterValueObject = {};

  for (const [key, fieldValue] of Object.entries(relation)) {
    if (fieldValue !== undefined) {
      value[key] = fieldValue;
    }
  }

  return value;
}

function validateOptionalRelationField(fieldName: string, value: string | undefined): void {
  if (value !== undefined) {
    validateRelationField(fieldName, value);
  }
}

function validateRelationField(fieldName: string, value: string): void {
  validateScalar(fieldName, value);
}

function validateWorldEntryType(type: WorldEntryInput["type"]): void {
  validateScalar("type", type);

  if (!VALID_WORLD_ENTRY_TYPES.has(type)) {
    throw new Error("Unsafe ontology type: type");
  }
}

function validateScalar(fieldName: string, value: string): void {
  const trimmedValue = value.trim();

  if (CONTROL_CHARACTER_PATTERN.test(value)) {
    throw new Error(`Unsafe ontology scalar: ${fieldName}`);
  }

  if (
    trimmedValue.startsWith("#") ||
    trimmedValue.startsWith("*") ||
    trimmedValue.startsWith("&") ||
    value.includes("---") ||
    value.includes("]") ||
    YAML_KEY_PATTERN.test(value) ||
    YAML_COERCIBLE_SCALAR_PATTERN.test(trimmedValue)
  ) {
    throw new Error(`Unsafe ontology scalar: ${fieldName}`);
  }
}

function validateSafeId(fieldName: string, value: string): void {
  if (!SAFE_ID_PATTERN.test(value) || !ID_REQUIRES_LETTER_PATTERN.test(value)) {
    throw new Error(`Unsafe ontology id: ${fieldName}`);
  }
}

function validateSafeTag(fieldName: string, value: string): void {
  if (!SAFE_TAG_PATTERN.test(value)) {
    throw new Error(`Unsafe ontology tag: ${fieldName}`);
  }
}

function validateFact(fieldName: string, value: string): void {
  if (
    CONTROL_CHARACTER_PATTERN.test(value) ||
    value.includes("---") ||
    MARKDOWN_HEADING_PATTERN.test(value.trim())
  ) {
    throw new Error(`Unsafe ontology fact: ${fieldName}`);
  }
}
