import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { rebuildIndexes } from "../runtime/ontology-index.js";
import { renderCharacterEntry, renderWorldEntry } from "../runtime/ontology.js";

test("rebuilds graph, search, and backlink indexes from Markdown", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-index-"));
  try {
    await mkdir(join(root, "10_ontology", "characters"), { recursive: true });
    await mkdir(join(root, "10_ontology", "places"), { recursive: true });
    await writeFile(
      join(root, "10_ontology", "characters", "arin.md"),
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character", "guard"],
        facts: ["Arin guards the [[North Gate|winter gate]]."],
        relations: [
          {
            target: "place-north-gate",
            relation: "guards",
            status: "confirmed",
            evidence: "Arin guards the winter gate.",
          },
        ],
      }),
    );
    await writeFile(
      join(root, "10_ontology", "places", "north-gate.md"),
      renderWorldEntry({
        id: "place-north-gate",
        type: "place",
        name: "North Gate",
        tags: ["place"],
        facts: ["The North Gate controls winter road access."],
        relations: [],
      }),
    );

    const indexes = await rebuildIndexes(root);

    assert.deepEqual(indexes.graph.nodes, [
      {
        id: "char-arin",
        type: "character",
        label: "Arin",
        source_file: "10_ontology/characters/arin.md",
        tags: ["character", "guard"],
      },
      {
        id: "place-north-gate",
        type: "place",
        label: "North Gate",
        source_file: "10_ontology/places/north-gate.md",
        tags: ["place"],
      },
    ]);
    assert.deepEqual(indexes.graph.edges, [
      {
        source: "char-arin",
        target: "place-north-gate",
        relation: "guards",
        status: "confirmed",
        source_file: "10_ontology/characters/arin.md",
        evidence: "Arin guards the winter gate.",
      },
    ]);
    assert.deepEqual(indexes.search.entries, [
      {
        id: "char-arin",
        title: "Arin",
        type: "character",
        source_file: "10_ontology/characters/arin.md",
        tags: ["character", "guard"],
        text: "Arin guards the winter gate.",
      },
      {
        id: "place-north-gate",
        title: "North Gate",
        type: "place",
        source_file: "10_ontology/places/north-gate.md",
        tags: ["place"],
        text: "The North Gate controls winter road access.",
      },
    ]);
    assert.deepEqual(indexes.backlinks, {
      "North Gate": ["10_ontology/characters/arin.md"],
    });

    assert.deepEqual(
      JSON.parse(await readFile(join(root, ".pineapplepen", "index", "graph.json"), "utf8")),
      indexes.graph,
    );
    assert.deepEqual(
      JSON.parse(await readFile(join(root, ".pineapplepen", "index", "search.json"), "utf8")),
      indexes.search,
    );
    assert.deepEqual(
      JSON.parse(await readFile(join(root, ".pineapplepen", "index", "backlinks.json"), "utf8")),
      indexes.backlinks,
    );
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("ignores invalid ontology documents and metadata directories", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-index-"));
  try {
    await mkdir(join(root, "10_ontology", "characters"), { recursive: true });
    await mkdir(join(root, ".pineapplepen", "ignored"), { recursive: true });
    await writeFile(
      join(root, "10_ontology", "characters", "missing-id.md"),
      "---\ntype: character\nname: Missing Id\n---\n\n# Missing Id\n\nMissing Id cites [[North Gate]].\n",
    );
    await writeFile(
      join(root, ".pineapplepen", "ignored", "generated.md"),
      "---\nid: char-generated\ntype: character\nname: Generated\n---\n\n# Generated\n\nGenerated cites [[North Gate]].\n",
    );

    const indexes = await rebuildIndexes(root);

    assert.deepEqual(indexes.graph.nodes, []);
    assert.deepEqual(indexes.search.entries, []);
    assert.deepEqual(indexes.backlinks, {});
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("sorts index output deterministically", async () => {
  const root = await mkdtemp(join(tmpdir(), "pineapplepen-index-"));
  try {
    await mkdir(join(root, "10_ontology", "characters"), { recursive: true });
    await writeFile(
      join(root, "10_ontology", "characters", "zara.md"),
      renderCharacterEntry({
        id: "char-zara",
        name: "Zara",
        tags: ["character"],
        facts: ["Zara studies [[North Gate]]."],
        relations: [{ target: "place-north-gate", relation: "studies", status: "inferred" }],
      }),
    );
    await writeFile(
      join(root, "10_ontology", "characters", "arin.md"),
      renderCharacterEntry({
        id: "char-arin",
        name: "Arin",
        tags: ["character"],
        facts: ["Arin guards [[North Gate]]."],
        relations: [{ target: "place-north-gate", relation: "guards", status: "confirmed" }],
      }),
    );

    const indexes = await rebuildIndexes(root);

    assert.deepEqual(
      indexes.graph.nodes.map((node) => node.id),
      ["char-arin", "char-zara"],
    );
    assert.deepEqual(
      indexes.graph.edges.map((edge) => edge.relation),
      ["guards", "studies"],
    );
    assert.deepEqual(indexes.backlinks, {
      "North Gate": ["10_ontology/characters/arin.md", "10_ontology/characters/zara.md"],
    });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
