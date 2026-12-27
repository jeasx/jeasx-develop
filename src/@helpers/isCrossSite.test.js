import assert from "node:assert/strict";
import { test } from "node:test";
import isCrossSite, { isForeignOrigin } from "./isCrossSite";

const request = (method, headers) =>
  /** @type {any} */ ({ method, headers: { host: "expo.example", ...headers } });

test("isCrossSite rejects forms of other sites", () => {
  assert.equal(isCrossSite(request("POST", { "sec-fetch-site": "same-origin" })), false);
  assert.equal(isCrossSite(request("POST", { "sec-fetch-site": "cross-site" })), true);
  assert.equal(isCrossSite(request("POST", { origin: "https://evil.example" })), true);
  assert.equal(isCrossSite(request("GET", { origin: "https://evil.example" })), false);
});

test("isForeignOrigin compares the origin for any method", () => {
  assert.equal(isForeignOrigin(request("GET", { origin: "https://expo.example" })), false);
  assert.equal(isForeignOrigin(request("GET", { origin: "https://evil.example" })), true);
  assert.equal(isForeignOrigin(request("GET", { origin: "null" })), true);
  assert.equal(isForeignOrigin(request("GET", {})), false);
});
