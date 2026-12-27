import assert from "node:assert/strict";
import { test } from "node:test";
import events from "./[events]";

const request = (method) => /** @type {any} */ ({ request: { method } });

test("streams events until the client disconnects", async (t) => {
  t.mock.timers.enable({ apis: ["setInterval"] });
  const response = events(request("GET"));
  const reader = response.body.getReader();
  const read = async () => new TextDecoder().decode((await reader.read()).value);
  assert.match(await read(), /^event: stats\ndata: .*"clients":1/);
  t.mock.timers.tick(1000);
  assert.match(await read(), /^event: stats\n/);
  await reader.cancel();

  // The first client isn't counted anymore.
  const next = events(request("GET")).body.getReader();
  assert.match(new TextDecoder().decode((await next.read()).value), /"clients":1/);
  await next.cancel();
});

test("answers HEAD with the headers only", () => {
  const response = events(request("HEAD"));
  assert.equal(response.body, null);
  assert.equal(response.headers.get("content-type"), "text/event-stream; charset=utf-8");
});
