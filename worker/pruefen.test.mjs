import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { pruefeAnfrage, MAX_BYTES } from "./pruefen.mjs";
const { erzeuge } = createRequire(import.meta.url)("../scripts/build_auftrag.js");

test("Anfragen prüfen", () => {
  assert.deepEqual(pruefeAnfrage('{"bild":"/9j/abc"}'), { bild: "/9j/abc" });
  assert.deepEqual(pruefeAnfrage('{"text":"Huhn"}'), { text: "Huhn" });
  for (const x of ["", "x", "null", "{}", '{"bild":"iVBOR"}', '{"text":" "}', '{"bild":"/9j/a","text":"b"}', '{"bild":5}', "a".repeat(MAX_BYTES + 1)]) assert.equal(pruefeAnfrage(x), null);
  assert.equal(pruefeAnfrage(JSON.stringify({ text: "a".repeat(9000) })).text.length, 8000);
});
test("auftrag.json passt zur Testliste", () => assert.equal(readFileSync(new URL("./auftrag.json", import.meta.url), "utf8"), erzeuge()));
