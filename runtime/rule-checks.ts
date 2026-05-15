export type RuleViolationKind = "negative" | "comparative" | "ornamental";

export interface RuleViolation {
  kind: RuleViolationKind;
  line: number;
  text: string;
}

export interface RuleCheckResult {
  ok: boolean;
  violations: RuleViolation[];
}

const NEGATIVE_RE =
  /\b(?:not|never|no|no longer|without|cannot|can't|isn't|aren't|wasn't|weren't|don't|doesn't|didn't|won't|wouldn't|couldn't|shouldn't|hasn't|haven't|hadn't)\b/i;
const COMPARATIVE_RE =
  /\b(?:different from|unlike|rather than|more than|less than|as opposed to|instead of)\b/i;
const ORNAMENTAL_RE =
  /\b(?:beautiful|tragic|fate|destiny|glorious|shimmering|haunting)\b/i;

export function validateCanonBody(body: string): RuleCheckResult {
  const violations: RuleViolation[] = [];

  body.split(/\r?\n/).forEach((line, index) => {
    const lineNumber = index + 1;

    if (NEGATIVE_RE.test(line)) {
      violations.push({ kind: "negative", line: lineNumber, text: line });
    }

    if (COMPARATIVE_RE.test(line)) {
      violations.push({ kind: "comparative", line: lineNumber, text: line });
    }

    if (ORNAMENTAL_RE.test(line)) {
      violations.push({ kind: "ornamental", line: lineNumber, text: line });
    }
  });

  return { ok: violations.length === 0, violations };
}
