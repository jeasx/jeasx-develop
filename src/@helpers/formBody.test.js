import assert from "node:assert/strict";
import { test } from "node:test";
import formBody from "./formBody";

const read = (body) => formBody(/** @type {any} */ ({ body }));

test("formBody returns the fields of a form", () => {
  assert.deepEqual(read({ name: "Ada", tag: ["a", "b"], qty: 2 }), {
    name: "Ada",
    tag: ["a", "b"],
    qty: 2,
  });
  assert.deepEqual(read("text"), {});
  assert.deepEqual(read(null), {});
});

test("formBody drops objects, which throw when they are converted", () => {
  const body = { name: { toString: 1 }, tag: [{ toString: 1 }], number: { valueOf: 1 }, ok: "1" };
  assert.deepEqual(read(body), { ok: "1" });
});
