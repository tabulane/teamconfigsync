import { strict as assert } from "node:assert";
import { test } from "node:test";
import {
  diffSettings,
  mergeSettings,
  parseSettings,
  stringifySettings,
} from "../teamcfg";

test("parses JSONC with comments and trailing commas", () => {
  const text = `{
    // editor settings
    "editor.tabSize": 2, /* inline */
    "editor.formatOnSave": true,
    "files.trimTrailingWhitespace": false,
  }`;
  const parsed = parseSettings(text);
  assert.deepEqual(parsed, {
    "editor.tabSize": 2,
    "editor.formatOnSave": true,
    "files.trimTrailingWhitespace": false,
  });
});

test("keeps comment-like text inside strings", () => {
  const parsed = parseSettings('{ "url": "https://example.com/a//b", "note": "/* x */" }');
  assert.equal(parsed.url, "https://example.com/a//b");
  assert.equal(parsed.note, "/* x */");
});

test("rejects non-object settings", () => {
  assert.throws(() => parseSettings("[]"));
  assert.throws(() => parseSettings("{invalid"));
});

test("diffs keys without exposing values", () => {
  const mine = { a: 1, b: 2, nest: { x: 1, y: 2 } };
  const theirs = { b: 3, c: 4, nest: { y: 2, x: 1 } };
  const diff = diffSettings(mine, theirs);
  assert.deepEqual(diff.onlyInMine, ["a"]);
  assert.deepEqual(diff.onlyInTheirs, ["c"]);
  assert.deepEqual(diff.different, ["b"]);
  assert.equal(diff.sameCount, 1); // nest is equal regardless of key order
});

test("merge lets the overlay win and merges nested objects", () => {
  const merged = mergeSettings(
    { a: 1, nest: { x: 1, y: 2 }, arr: [1] },
    { a: 9, nest: { y: 3 }, arr: [2, 3] }
  );
  assert.deepEqual(merged, { a: 9, nest: { x: 1, y: 3 }, arr: [2, 3] });
});

test("stringify sorts keys", () => {
  const out = stringifySettings({ b: 1, a: { d: 4, c: 3 } });
  assert.ok(out.indexOf('"a"') < out.indexOf('"b"'));
  assert.ok(out.indexOf('"c"') < out.indexOf('"d"'));
});
