import assert from "node:assert/strict";
import test from "node:test";
import { parseMarkdown, serializeMarkdown } from "../runtime/frontmatter.js";

test("parses frontmatter and body", () => {
  const doc = parseMarkdown(`---
id: char-arin
type: character
name: Arin
tags: [character, protagonist]
relations:
  - target: place-north-gate
    relation: guards
    status: confirmed
---

# Arin

Arin guards the North Gate.
`);

  assert.equal(doc.frontmatter.id, "char-arin");
  assert.equal(doc.frontmatter.type, "character");
  assert.deepEqual(doc.frontmatter.tags, ["character", "protagonist"]);
  assert.deepEqual(doc.frontmatter.relations, [
    { target: "place-north-gate", relation: "guards", status: "confirmed" },
  ]);
  assert.match(doc.body, /Arin guards/);
});

test("serializes frontmatter with stable ordering", () => {
  const markdown = serializeMarkdown(
    {
      type: "character",
      id: "char-arin",
      name: "Arin",
      status: "confirmed",
      tags: ["character"],
    },
    "# Arin\n\nArin guards the North Gate.\n",
  );

  assert.equal(markdown, `---
id: char-arin
type: character
name: Arin
status: confirmed
tags: [character]
---

# Arin

Arin guards the North Gate.
`);
});

test("serializes title, tags, and relations in stable frontmatter order", () => {
  const markdown = serializeMarkdown(
    {
      zeta: "last",
      type: "character",
      title: "Gate Captain",
      tags: ["character", "guard"],
      relations: [{ target: "place-north-gate", relation: "guards" }],
      id: "char-arin",
      alpha: "first",
    },
    "# Arin\n",
  );

  assert.equal(markdown, `---
id: char-arin
type: character
title: Gate Captain
tags: [character, guard]
relations:
  - target: place-north-gate
    relation: guards
alpha: first
zeta: last
---

# Arin
`);
});

test("normalizes serialized Markdown body to end with a newline", () => {
  const markdown = serializeMarkdown({ id: "doc-body" }, "# Body");

  assert.equal(markdown, `---
id: doc-body
---

# Body
`);
  assert.ok(markdown.endsWith("# Body\n"));
});

test("parses frontmatter with CRLF line endings", () => {
  const doc = parseMarkdown(
    "---\r\nid: char-arin\r\ntype: character\r\ntags: [character, protagonist]\r\n---\r\n\r\n# Arin\r\n",
  );

  assert.equal(doc.frontmatter.id, "char-arin");
  assert.equal(doc.frontmatter.type, "character");
  assert.deepEqual(doc.frontmatter.tags, ["character", "protagonist"]);
  assert.equal(doc.body, "\r\n# Arin\r\n");
});

test("round-trips top-level object frontmatter", () => {
  const markdown = serializeMarkdown(
    {
      metadata: {
        draft: false,
        priority: 2,
        owner: "Arin",
      },
    },
    "# Arin\n",
  );

  const doc = parseMarkdown(markdown);

  assert.deepEqual(doc.frontmatter.metadata, {
    draft: false,
    priority: 2,
    owner: "Arin",
  });
  assert.equal(doc.body, "\n# Arin\n");
});

test("parses Markdown without frontmatter", () => {
  const doc = parseMarkdown("# Plain\n\nBody\n");
  assert.deepEqual(doc.frontmatter, {});
  assert.equal(doc.body, "# Plain\n\nBody\n");
});
