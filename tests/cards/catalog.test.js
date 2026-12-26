import test from "node:test";
import assert from "node:assert/strict";
import { gzipSync } from "node:zlib";
import { Readable } from "node:stream";
import { buildCatalog } from "../../scripts/catalog-import.js";
import { indexCatalog } from "../../src/services/catalog.js";

const card = { object:"card", oracle_id:"sample", name:"Silver Hill", type_line:"Creature", image_uris:{}, oracle_text:"unused" };
const records = [card, { ...card, printed_name:"Silberhügel" },
  { ...card, name:"Silver Gate", oracle_id:"other", type_line:"Land", card_faces:[{ name:"Other Side", printed_name:"Rückseite" }] }];

test("JSON array groups printings and indexes translations, faces and partial names", async () => {
  const data = await buildCatalog(Readable.from([Buffer.from(JSON.stringify(records))]));
  assert.equal(data.printings,3);
  assert.equal(data.cards.length,2);
  const index = indexCatalog(data);
  assert.equal(index.search("Silberhugel")[0].name,"Silver Hill");
  assert.equal(index.search("Rückseite")[0].name,"Silver Gate");
  assert.equal(index.search("silver").length,2);
  assert.ok(!JSON.stringify(data).includes("image_uris"));
  assert.ok(!JSON.stringify(data).includes("unused"));
});

test("compressed JSONL works even across a split gzip header", async () => {
  const compressed = gzipSync(records.map(item=>JSON.stringify(item)).join("\n"));
  const data = await buildCatalog(Readable.from([compressed.subarray(0,1),compressed.subarray(1)]), true);
  assert.equal(data.printings,3);
});

test("corrupt and empty inputs fail", async () => {
  for (const text of ["[]", "[{}", "[null]"]) {
    await assert.rejects(buildCatalog(Readable.from([Buffer.from(text)])));
  }
});
