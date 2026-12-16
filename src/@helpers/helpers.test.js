import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import jsonScript from "./jsonScript";
import { hashInts, seededRandom } from "./random";
import textField from "./textField";
import toInt from "./toInt";
import wantsJson from "./wantsJson";

test("toInt parses, truncates and clamps", () => {
  assert.equal(toInt("4", { min: 1, max: 10 }), 4);
  assert.equal(toInt("4.9", { min: 1, max: 10 }), 4);
  assert.equal(toInt("99", { min: 1, max: 10 }), 10);
  assert.equal(toInt("-5", { min: 1, max: 10 }), 1);
  assert.equal(toInt("abc", { min: 1, max: 10 }), 1);
  assert.equal(toInt(undefined, { min: 1, max: 5, fallback: 3 }), 3);
});

test("textField keeps strings only", () => {
  assert.equal(textField("hello", 3), "hel");
  assert.equal(textField("hello"), "hello");
  assert.equal(textField(["a", "b"]), "");
  assert.equal(textField(undefined), "");
});

test("seededRandom repeats its sequence for the same seed", () => {
  const a = seededRandom(42);
  const b = seededRandom(42);
  for (let i = 0; i < 5; i++) {
    const value = a();
    assert.equal(value, b());
    assert.ok(value >= 0 && value < 1);
  }
});

test("hashInts is stable", () => {
  assert.equal(hashInts(3, 4), hashInts(3, 4));
  assert.notEqual(hashInts(3, 4), hashInts(4, 3));
});

test("jsonScript keeps the script element closed", async () => {
  const data = { text: "</script><script>alert(1)</script>" };
  const markup = await jsxToString(jsonScript(data));
  assert.ok(!markup.includes("<"));
  assert.deepEqual(JSON.parse(markup), data);
  assert.equal(await jsxToString(jsonScript(undefined)), "null");
});

test("wantsJson checks the Accept header", () => {
  const request = (accept) => /** @type {any} */ ({ headers: { accept } });
  assert.equal(wantsJson(request("application/json")), true);
  assert.equal(wantsJson(request("text/html,application/xhtml+xml,*/*;q=0.8")), false);
  assert.equal(wantsJson(request(undefined)), false);
});
