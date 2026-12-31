import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { approved, chordParts, isPath, validateConfig, validatePlayers, validateTouch } from "../web/contracts.mjs";

const base = "a".repeat(64);
const patch = "b".repeat(64);
const path = "work/i18n/patched/example.fr.swf";
const fixture = {
  source: { sha256: base },
  language: { coverage: 3, entries: { fr: { patch: path } } },
};
function manifest() {
  return {
    schema_version: 1, eligible: true, language: "fr", base_sha256: base, patched_sha256: patch,
    coverage_total: 3, coverage_translated: 3, blockers: [],
    prerequisites: Object.fromEntries([
      "coverage_100", "qa_valid", "roundtrip_exact", "font_coverage",
      "font_valid", "layout_valid", "gameplay_valid",
    ].map((key) => [key, true])),
    roundtrip: { exact_ids: 3, total_ids: 3, mismatch_ids: [] },
    artifact: { patched: path, activation_path_published: true },
  };
}

test("only complete, published artifacts for the selected base and language are eligible", () => {
  assert.equal(approved(manifest(), "fr", fixture), true);
  for (const change of [
    (value) => { value.eligible = "true"; },
    (value) => { value.language = "en"; },
    (value) => { value.base_sha256 = patch; },
    (value) => { value.patched_sha256 = base; },
    (value) => { value.blockers.push("layout_valid"); },
    (value) => { value.prerequisites.layout_valid = false; },
    (value) => { value.prerequisites.font_coverage = 1; },
    (value) => { value.coverage_translated = 2; },
    (value) => { value.roundtrip.mismatch_ids = [2]; },
    (value) => { value.artifact.activation_path_published = false; },
    (value) => { value.artifact.patched = "work/i18n/candidates/example.fr.swf"; },
  ]) {
    const value = manifest();
    change(value);
    assert.equal(approved(value, "fr", fixture), false);
  }
  assert.equal(approved(null, "fr", fixture), false);
});

const players = [
  { device: 1, deadzone: .35, bindings: { hit: { out: "KeyA", keys: "ShiftLeft+KeyA", pad: "a0++b0" } } },
  { device: 2, deadzone: .45, bindings: { hit: { out: "Numpad1", keys: "Digit1", pad: "a0++b0" } } },
];

test("controls support axis polarity, chords and independent controller slots", () => {
  assert.deepEqual(chordParts("a0++b0", "pad"), ["a0+", "b0"]);
  assert.deepEqual(chordParts("a0-+a1+", "pad"), ["a0-", "a1+"]);
  assert.deepEqual(validatePlayers(players, players, (id) => id), players);
  const next = structuredClone(players);
  next[1].device = 1;
  next[1].bindings.hit.pad = "b0+a0+";
  assert.throws(() => validatePlayers(next, players, (id) => id), /conflict/);
  next[1].device = 2;
  next[1].bindings.hit.pad = "a0+++b0";
  assert.throws(() => validatePlayers(next, players, (id) => id), /bad/);
});

test("touch presets can reassign or disable buttons without changing spacer cells", () => {
  const layout = { deck: [["A", "hit"], ["", null]] };
  assert.deepEqual(validateTouch({ deck: ["hit", null] }, layout, players[0].bindings), { deck: ["hit", null] });
  assert.deepEqual(validateTouch({ deck: [null, null] }, layout, players[0].bindings), { deck: [null, null] });
  assert.throws(() => validateTouch({ deck: ["hit", "hit"] }, layout, players[0].bindings), /touch/);
});
test("paths are relative and cannot escape to a host, query or personal directory", () => {
  for (const path of ["../private", "/home/local", "//other.test/x", "https://other.test/x",
    "assets/%2e%2e/example", "assets\\example", "assets/main.swf?value=1", "assets/./main.swf"]) {
    assert.equal(isPath(path), false);
  }
  assert.equal(isPath("assets/main.swf"), true);
});

test("browser config and both first-party catalogues stay in sync", () => {
  const read = (file) => JSON.parse(readFileSync(new URL(`../web/${file}.json`, import.meta.url)));
  const config = validateConfig(read("config"));
  const en = read("en");
  const fr = read("fr");
  assert.deepEqual(Object.keys(en).sort(), Object.keys(fr).sort());
  for (const key of Object.keys(en)) {
    assert.ok(en[key] && fr[key]);
    const placeholders = (value) => Array.from(value.matchAll(/\{\w+\}/g), ([match]) => match).sort();
    assert.deepEqual(placeholders(en[key]), placeholders(fr[key]));
  }
  assert.equal(validatePlayers(config.players, config.players, (id) => id).length, 2);
});
