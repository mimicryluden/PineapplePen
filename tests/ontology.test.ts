import assert from "node:assert/strict";
import test from "node:test";
import { validateCanonBody } from "../runtime/rule-checks.js";
import { renderCharacterEntry, renderWorldEntry } from "../runtime/ontology.js";

test("renders concise character entry", () => {
  const markdown = renderCharacterEntry({
    id: "char-arin",
    name: "Arin",
    tags: ["character", "protagonist"],
    facts: [
      "Arin guards the North Gate.",
      "Arin values public duty over private safety.",
      " ",
    ],
    relations: [
      { target: "place-north-gate", relation: "guards", status: "confirmed" },
    ],
  });

  assert.equal(markdown, `---
id: char-arin
type: character
name: Arin
status: confirmed
tags: [character, protagonist]
relations:
  - target: place-north-gate
    relation: guards
    status: confirmed
---

# Arin

Arin guards the North Gate.
Arin values public duty over private safety.
`);
});

test("renders world entry with allowed non-character ontology type", () => {
  const markdown = renderWorldEntry({
    id: "rule-gate-oath",
    type: "rule",
    name: "Gate Oath",
    tags: ["rule"],
    facts: [" The Gate Oath binds guards to the North Gate until sunrise. "],
    relations: [],
  });

  assert.equal(markdown, `---
id: rule-gate-oath
type: rule
name: Gate Oath
status: confirmed
tags: [rule]
relations: []
---

# Gate Oath

The Gate Oath binds guards to the North Gate until sunrise.
`);
});

test("rejects unsafe world entry types at runtime", () => {
  const baseEntry = {
    id: "rule-gate-oath",
    name: "Gate Oath",
    tags: ["rule"],
    facts: ["The Gate Oath binds guards to the North Gate until sunrise."],
    relations: [],
  };

  for (const type of ["character", "rule\nstatus: inferred", "rule---\nstatus: inferred", "legend"]) {
    assert.throws(
      () =>
        renderWorldEntry({
          ...baseEntry,
          type,
        } as never),
      type === "legend" ? /Unsafe ontology type: type/ : /Unsafe ontology scalar: type|Unsafe ontology type: type/,
    );
  }
});

test("flags negative, comparative, and ornamental canon prose with line text", () => {
  const result = validateCanonBody(
    "Arin is not a coward.\nArin is different from ordinary guards.\nArin carries a tragic oath.\n",
  );

  assert.equal(result.ok, false);
  assert.deepEqual(result.violations, [
    { kind: "negative", line: 1, text: "Arin is not a coward." },
    { kind: "comparative", line: 2, text: "Arin is different from ordinary guards." },
    { kind: "ornamental", line: 3, text: "Arin carries a tragic oath." },
  ]);
});

test("accepts affirmative canon prose", () => {
  const result = validateCanonBody(
    "Arin guards the North Gate.\nThe Gate Oath binds guards to sunrise.\n",
  );

  assert.deepEqual(result, { ok: true, violations: [] });
});

test("rejects invalid canon body before rendering", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin is not a coward.", "Arin is more than a guard."],
        relations: [],
      }),
    /Canon body failed rule checks: negative, comparative/,
  );
});

test("rejects unsafe ontology ids and tags before frontmatter serialization", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "Char-Arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology id: id/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character", "role]"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: tags\[1\]/,
  );
});

test("rejects parser-coercible frontmatter scalars", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "12345",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology id: id/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "true",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );

  for (const name of ["yes", "ON", "~"]) {
    assert.throws(
      () =>
        renderCharacterEntry({
          id: "char-arin",
          name,
          tags: ["character"],
          facts: ["Arin guards the North Gate."],
          relations: [],
        }),
      /Unsafe ontology scalar: name/,
    );
  }

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "*alias",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [{ target: "12345", relation: "guards", status: "confirmed" }],
      }),
    /Unsafe ontology id: relations\[0\]\.target/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [{ target: "&anchor", relation: "guards", status: "confirmed" }],
      }),
    /Unsafe ontology id: relations\[0\]\.target/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [{ target: "place-north-gate", relation: "&anchor", status: "confirmed" }],
      }),
    /Unsafe ontology scalar: relations\[0\]\.relation/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [
          {
            target: "place-north-gate",
            relation: "guards",
            status: "confirmed",
            evidence: "12345",
          },
        ],
      }),
    /Unsafe ontology scalar: relations\[0\]\.evidence/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [
          {
            target: "place-north-gate",
            relation: "guards",
            status: "confirmed",
            evidence: "&anchor",
          },
        ],
      }),
    /Unsafe ontology scalar: relations\[0\]\.evidence/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [
          {
            target: "place-north-gate",
            relation: "guards",
            status: "confirmed",
            evidence: "off",
          },
        ],
      }),
    /Unsafe ontology scalar: relations\[0\]\.evidence/,
  );
});

test("rejects newline, control character, delimiter, and yaml-key frontmatter injection", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin\nstatus: inferred",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin\u0001",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "---",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "status: inferred",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "# Injected",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [],
      }),
    /Unsafe ontology scalar: name/,
  );
});

test("rejects relation-field frontmatter injection", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [
          {
            target: "place-north-gate",
            relation: "guards",
            status: "confirmed",
            evidence: "status: inferred",
          },
        ],
      }),
    /Unsafe ontology scalar: relations\[0\]\.evidence/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate."],
        relations: [
          {
            target: "place-north-gate",
            relation: "guards",
            status: "confirmed",
            evidence: "# Injected",
          },
        ],
      }),
    /Unsafe ontology scalar: relations\[0\]\.evidence/,
  );
});

test("rejects fact frontmatter delimiter and raw control characters", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards --- the North Gate."],
        relations: [],
      }),
    /Unsafe ontology fact: facts\[0\]/,
  );

  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards the North Gate.\u0001"],
        relations: [],
      }),
    /Unsafe ontology fact: facts\[0\]/,
  );
});

test("rejects facts that render as markdown headings", () => {
  assert.throws(
    () =>
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["# Injected Heading"],
        relations: [],
      }),
    /Unsafe ontology fact: facts\[0\]/,
  );
});

test("keeps wikilinks acceptable in ontology facts", () => {
  const markdown = renderCharacterEntry({
    id: "char-arin",
    name: "Arin",
    tags: ["character"],
    facts: ["Arin guards [[North Gate]]."],
    relations: [],
  });

  assert.match(markdown, /Arin guards \[\[North Gate\]\]\./);
});
