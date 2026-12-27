import assert from "node:assert/strict";
import { test } from "node:test";
import cachedManifest from "./cachedManifest";
import { createRegistry, fetchManifest } from "./registry";

/** Replaces the npm registry, so the tests need no network. Returns the requested URLs. */
function mockRegistry(t, answer) {
  const urls = [];
  t.mock.method(globalThis, "fetch", async (url, { signal }) => {
    urls.push(url);
    return answer(signal);
  });
  return urls;
}

const manifest = () => Response.json({ name: "a", version: "1.0.0", dist: { size: 1 } });

/** Never answers, but gives up like fetch() when the signal aborts. */
const hang = (signal) =>
  new Promise((_, reject) => {
    signal.addEventListener("abort", () => reject(signal.reason));
  });

test("keeps only the fields shown in the tree", async (t) => {
  const urls = mockRegistry(t, manifest);
  const { dependencies, description, ...rest } = await fetchManifest("@scope/a");
  assert.deepEqual(rest, { name: "a", version: "1.0.0" });
  assert.deepEqual(urls, ["https://registry.npmjs.org/@scope%2Fa/latest"]);
});

test("gives up after a timeout", async (t) => {
  const { timeout } = AbortSignal;
  let ms = 0;
  // Don't really wait that long.
  t.mock.method(AbortSignal, "timeout", (value) => ((ms = value), timeout(1)));
  mockRegistry(t, hang);
  // The timer of a signal doesn't keep the process alive on its own.
  const alive = setInterval(() => {}, 1000);
  t.after(() => clearInterval(alive));
  await assert.rejects(fetchManifest("a"), { name: "TimeoutError" });
  assert.equal(ms, 5000);
});

test("still stops when the tree is replaced", async (t) => {
  mockRegistry(t, hang);
  const controller = new AbortController();
  const pending = createRegistry(controller.signal).get("a");
  controller.abort();
  await assert.rejects(pending, { name: "AbortError" });
});

test("asks the registry once for all visitors", async (t) => {
  t.mock.timers.enable({ apis: ["Date"] });
  const urls = mockRegistry(t, manifest);
  const visit = () => createRegistry(undefined, cachedManifest).get("cached");
  await Promise.all([visit(), visit()]);
  await visit();
  assert.equal(urls.length, 1);

  t.mock.timers.tick(10 * 60_000);
  await visit();
  assert.equal(urls.length, 2);
});

test("tries again after an error", async (t) => {
  const answers = [() => new Response("", { status: 503 }), manifest];
  mockRegistry(t, () => answers.shift()());
  await assert.rejects(cachedManifest("flaky"), /503/);
  assert.equal((await cachedManifest("flaky")).version, "1.0.0");
});
