import { isAbsolute, relative, resolve } from "node:path";

const SAFE_SEGMENT_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;
const SAFE_WORK_ID_PATTERN = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/;
const TITLE_MAX_LENGTH = 160;
const TITLE_CONTROL_PATTERN = /[\u0000-\u001f\u007f]/;

export function assertSafeSegment(segment: string, label = "path segment"): string {
  if (
    segment === "" ||
    segment === "." ||
    segment === ".." ||
    isAbsolute(segment) ||
    segment.includes("/") ||
    segment.includes("\\") ||
    !SAFE_SEGMENT_PATTERN.test(segment)
  ) {
    throw new Error(`Invalid ${label}`);
  }

  return segment;
}

export function assertSafeWorkId(workId: string): string {
  if (!SAFE_WORK_ID_PATTERN.test(workId)) {
    throw new Error("Invalid work id");
  }

  return workId;
}

export function assertValidTitle(title: string): string {
  const normalizedTitle = title.trim();

  if (
    normalizedTitle === "" ||
    normalizedTitle.length > TITLE_MAX_LENGTH ||
    TITLE_CONTROL_PATTERN.test(normalizedTitle)
  ) {
    throw new Error("Invalid title");
  }

  return normalizedTitle;
}

export function resolveInside(root: string, ...segments: string[]): string {
  if (segments.some((segment) => segment.includes("\\"))) {
    throw new Error("Resolved path escapes root");
  }

  const resolvedRoot = resolve(root);
  const resolvedTarget = resolve(resolvedRoot, ...segments);
  const relativeTarget = relative(resolvedRoot, resolvedTarget);

  if (
    relativeTarget === ".." ||
    relativeTarget.startsWith(`../`) ||
    relativeTarget.startsWith("..\\") ||
    isAbsolute(relativeTarget)
  ) {
    throw new Error("Resolved path escapes root");
  }

  return resolvedTarget;
}

export function isPathInside(root: string, target: string): boolean {
  const resolvedRoot = resolve(root);
  const resolvedTarget = resolve(target);
  const relativeTarget = relative(resolvedRoot, resolvedTarget);

  return (
    relativeTarget === "" ||
    (!relativeTarget.startsWith("../") &&
      !relativeTarget.startsWith("..\\") &&
      relativeTarget !== ".." &&
      !isAbsolute(relativeTarget))
  );
}
