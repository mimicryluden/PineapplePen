import type {
  Frontmatter,
  FrontmatterValue,
  FrontmatterValueObject,
  MarkdownDocument,
} from "./types.js";

const ORDERED_KEYS = ["id", "type", "name", "title", "status", "tags", "relations"];

export function parseMarkdown(markdown: string): MarkdownDocument {
  const openingMatch = /^---\r?\n/.exec(markdown);
  if (openingMatch === null) {
    return { frontmatter: {}, body: markdown };
  }

  const frontmatterStart = openingMatch[0].length;
  const content = markdown.slice(frontmatterStart);
  const closingMatch = /(?:^|\r?\n)---(?:\r?\n|$)/.exec(content);

  if (closingMatch === null) {
    return { frontmatter: {}, body: markdown };
  }

  return {
    frontmatter: parseFrontmatterLines(content.slice(0, closingMatch.index).split(/\r?\n/)),
    body: content.slice(closingMatch.index + closingMatch[0].length),
  };
}

export function serializeMarkdown(frontmatter: Frontmatter, body: string): string {
  const keys = orderedFrontmatterKeys(frontmatter);
  const serialized = keys.flatMap((key) => serializeEntry(key, frontmatter[key]));
  const normalizedBody = body.endsWith("\n") ? body : `${body}\n`;

  return `---\n${serialized.join("\n")}\n---\n\n${normalizedBody}`;
}

function parseFrontmatterLines(lines: string[]): Frontmatter {
  const frontmatter: Frontmatter = {};
  let currentArrayKey: string | undefined;
  let currentObjectKey: string | undefined;
  let currentObject: FrontmatterValueObject | undefined;

  for (const line of lines) {
    if (line.trim() === "") {
      continue;
    }

    const topLevelMatch = /^([A-Za-z0-9_-]+):(.*)$/.exec(line);
    if (topLevelMatch !== null) {
      const [, key, rawValue] = topLevelMatch;

      currentArrayKey = undefined;
      currentObjectKey = undefined;
      currentObject = undefined;

      if (key === undefined || rawValue === undefined) {
        continue;
      }

      const value = rawValue.trim();
      if (value === "") {
        frontmatter[key] = [];
        currentArrayKey = key;
        currentObjectKey = key;
        continue;
      }

      frontmatter[key] = parseValue(value);
      continue;
    }

    const listItemMatch = /^  - ([A-Za-z0-9_-]+):(.*)$/.exec(line);
    if (listItemMatch !== null && currentArrayKey !== undefined) {
      const [, key, rawValue] = listItemMatch;

      if (key === undefined || rawValue === undefined) {
        continue;
      }

      currentObject = { [key]: parseValue(rawValue.trim()) };
      currentObjectKey = undefined;
      const existing = frontmatter[currentArrayKey];
      const objectArray: FrontmatterValueObject[] = Array.isArray(existing)
        ? (existing as FrontmatterValueObject[])
        : [];

      objectArray.push(currentObject);

      if (objectArray !== existing) {
        frontmatter[currentArrayKey] = [currentObject];
      }
      continue;
    }

    const objectPropertyMatch = /^    ([A-Za-z0-9_-]+):(.*)$/.exec(line);
    if (objectPropertyMatch !== null && currentObject !== undefined) {
      const [, key, rawValue] = objectPropertyMatch;

      if (key !== undefined && rawValue !== undefined) {
        currentObject[key] = parseValue(rawValue.trim());
      }
      continue;
    }

    const topLevelObjectPropertyMatch = /^  ([A-Za-z0-9_-]+):(.*)$/.exec(line);
    if (topLevelObjectPropertyMatch !== null && currentObjectKey !== undefined) {
      const [, key, rawValue] = topLevelObjectPropertyMatch;

      if (key !== undefined && rawValue !== undefined) {
        const existing = frontmatter[currentObjectKey];
        const objectValue: FrontmatterValueObject = isFrontmatterObject(existing) ? existing : {};

        objectValue[key] = parseValue(rawValue.trim());
        frontmatter[currentObjectKey] = objectValue;
      }
    }
  }

  return frontmatter;
}

function parseValue(value: string): FrontmatterValue {
  if (value.startsWith("[") && value.endsWith("]")) {
    const inner = value.slice(1, -1).trim();
    return inner === "" ? [] : inner.split(",").map((item) => parseString(item.trim()));
  }

  if (value === "true") {
    return true;
  }

  if (value === "false") {
    return false;
  }

  if (value === "null") {
    return null;
  }

  const numberValue = Number(value);
  if (value !== "" && Number.isFinite(numberValue) && String(numberValue) === value) {
    return numberValue;
  }

  return parseString(value);
}

function parseString(value: string): string {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }

  return value;
}

function orderedFrontmatterKeys(frontmatter: Frontmatter): string[] {
  const keys = Object.keys(frontmatter);
  const ordered = ORDERED_KEYS.filter((key) => key in frontmatter);
  const remaining = keys
    .filter((key) => !ORDERED_KEYS.includes(key))
    .sort((left, right) => left.localeCompare(right));

  return [...ordered, ...remaining];
}

function serializeEntry(key: string, value: FrontmatterValue | undefined): string[] {
  if (value === undefined) {
    return [];
  }

  if (Array.isArray(value)) {
    if (value.every((item) => typeof item === "string")) {
      return [`${key}: [${value.join(", ")}]`];
    }

    return [
      `${key}:`,
      ...value.flatMap((item) => serializeObjectListItem(item as FrontmatterValueObject)),
    ];
  }

  if (isFrontmatterObject(value)) {
    return [`${key}:`, ...serializeObject(value, "  ")];
  }

  return [`${key}: ${serializeScalar(value)}`];
}

function serializeObjectListItem(object: FrontmatterValueObject): string[] {
  const [firstKey, ...remainingKeys] = Object.keys(object);
  if (firstKey === undefined) {
    return ["  -"];
  }

  return [
    `  - ${firstKey}: ${serializeScalar(object[firstKey])}`,
    ...remainingKeys.map((key) => `    ${key}: ${serializeScalar(object[key])}`),
  ];
}

function serializeObject(object: FrontmatterValueObject, indent: string): string[] {
  return Object.keys(object).map((key) => `${indent}${key}: ${serializeScalar(object[key])}`);
}

function serializeScalar(value: FrontmatterValue | undefined): string {
  if (Array.isArray(value)) {
    return `[${value.map((item) => String(item)).join(", ")}]`;
  }

  if (isFrontmatterObject(value)) {
    return String(value);
  }

  return String(value);
}

function isFrontmatterObject(
  value: FrontmatterValue | undefined,
): value is FrontmatterValueObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
