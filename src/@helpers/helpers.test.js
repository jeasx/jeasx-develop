import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { request } from "node:http";
import { test } from "node:test";
import jsonScript from "./jsonScript";
import { hashInts, seededRandom } from "./random";
import requestSignal from "./requestSignal";
import sleep from "./sleep";
import testServer from "./testServer";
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

test("requestSignal aborts when the client leaves, also for a POST with a body", async () => {
  // Needs a real connection, as inject() can't close one.
  const seen = Promise.withResolvers();
  const app = testServer(async ({ reply }) => {
    const signal = requestSignal(reply);
    // The body is read by now, which closes the request, but the client still waits.
    await sleep(50);
    seen.resolve(signal);
    await sleep(5000, signal).catch(() => {});
  });
  const url = await app.listen({ port: 0, host: "127.0.0.1" });
  try {
    const client = request(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
    });
    client.on("error", () => {});
    client.end("{}");
    const signal = await seen.promise;
    assert.equal(signal.aborted, false);

    const aborted = new Promise((resolve) => signal.addEventListener("abort", resolve));
    client.destroy();
    await aborted;
    assert.match(signal.reason.message, /disconnected/);
  } finally {
    await app.close();
  }
});
