import assert from "node:assert/strict";
import { test } from "node:test";
import layoutKeys from "./keys";

test("covers whole octaves from C to C", () => {
  const keys = layoutKeys([62, 71]);
  assert.deepEqual(
    keys.map((key) => key.pitch),
    [60, 61, 62, 63, 64, 65, 66, 67, 68, 69, 70, 71, 72],
  );
  assert.equal(keys.filter((key) => key.black).length, 5);
  assert.equal(layoutKeys([60, 72]).length, 13);
  assert.equal(layoutKeys([38, 81]).length, 49);
});

test("white keys fill the width, black ones sit on the gaps", () => {
  const keys = layoutKeys([60, 72]);
  const whites = keys.filter((key) => !key.black);
  whites.forEach((key, index) => assert.ok(Math.abs(key.x - index / 8) < 1e-9));
  assert.ok(Math.abs(whites.at(-1).x + whites.at(-1).width - 1) < 1e-9);
  const [, cSharp, d] = keys;
  assert.ok(Math.abs(cSharp.x + cSharp.width / 2 - d.x) < 1e-9);
});
