import assert from "node:assert/strict";
import { test } from "node:test";
import runCommand from "./runCommand";

/** Runs a command with plain objects in place of the elements. */
async function run(t, fetch) {
  const element = () => ({ textContent: "", hidden: true, disabled: false, dataset: {} });
  const elements = /** @type {any} */ ({
    button: element(),
    output: element(),
    status: element(),
    headers: element(),
    json: element(),
  });
  t.mock.method(globalThis, "fetch", async () => {
    assert.equal(elements.button.disabled, true);
    return fetch();
  });
  await runCommand({ method: "GET" }, elements);
  return elements;
}

test("shows the answer", async (t) => {
  const { button, output, status, headers, json } = await run(t, () =>
    Response.json({ id: 1 }, { status: 405, statusText: "Nope", headers: { allow: "GET" } }),
  );
  assert.equal(status.textContent, "405 Nope");
  assert.equal(headers.textContent, "Allow: GET");
  assert.deepEqual(JSON.parse(json.textContent), { id: 1 });
  assert.equal(output.dataset.status, "4");
  assert.equal(output.hidden, false);
  assert.equal(button.disabled, false);
});

test("shows an error and enables the button again if the request fails", async (t) => {
  const failures = [
    () => Promise.reject(new TypeError("Failed to fetch")),
    () => new Response("<h1>Bad gateway</h1>", { status: 502 }),
  ];
  for (const failure of failures) {
    const { button, output, status, headers } = await run(t, failure);
    assert.equal(status.textContent, "Request failed");
    assert.notEqual(headers.textContent, "");
    assert.equal(output.dataset.status, "error");
    assert.equal(output.hidden, false);
    assert.equal(button.disabled, false);
    t.mock.restoreAll();
  }
});
