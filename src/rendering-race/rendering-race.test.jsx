import { jsxToStream, jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import streaming from "./[streaming]";
import waiting from "./[waiting]";
import { isSource } from "./data";
import { PARTS, verdict } from "./lanes";
import { parseSettings, toQuery } from "./settings";

/** Renders a page without the network and with fast data, and notes the time of each chunk. */
async function race(Page) {
  const settings = { ...parseSettings({}), data: { factor: 0.1 } };
  const context = { settings };
  const start = performance.now();
  const chunks = [];
  for await (const chunk of jsxToStream.call(context, <Page />)) {
    chunks.push({ chunk: String(chunk), time: performance.now() - start });
  }
  return chunks;
}

const partsIn = (markup) => [...markup.matchAll(/data-part="(\w+)"/g)].map(([, id]) => id);

test("waiting sends everything at once, streaming part by part", async () => {
  const [waited, streamed] = await Promise.all([race(waiting), race(streaming)]);
  const all = PARTS.map(({ id }) => id);

  // Nothing until the slowest data is there, then all chunks right after each other.
  assert.deepEqual(partsIn(waited.map(({ chunk }) => chunk).join("")), all);
  assert.ok(waited[0].time > 170);
  assert.ok(waited.at(-1).time - waited[0].time < 50);

  assert.deepEqual(partsIn(streamed[0].chunk), ["frame"]);
  assert.ok(streamed[0].time < waited[0].time / 2);
  assert.ok(streamed.length >= 4);

  // The same page in the end.
  const markup = (chunks) => chunks.map(({ chunk }) => chunk).join("");
  assert.equal(markup(streamed), markup(waited));
});

test("only takes settings from the lists", async () => {
  const { data, network, js } = parseSettings({ data: "99999", network: ["far"], js: "x" });
  assert.deepEqual([data.id, network.id, js], ["normal", "mobile", true]);
  const query = "?data=slow&network=far&js=off";
  assert.equal(toQuery(parseSettings(Object.fromEntries(new URLSearchParams(query)))), query);
});

test("only knows its own data", () => {
  assert.equal(isSource("reviews"), true);
  assert.equal(isSource("constructor"), false);
  assert.equal(isSource(undefined), false);
});

test("sums up the race", async () => {
  const waiting = { first: 1950, complete: 1950 };
  const streaming = { first: 160, complete: 1960 };
  const say = (browser) => verdict({ waiting, streaming, browser });
  assert.match(
    say({ first: 300, complete: 2250 }),
    /after 0\.16 s, 1\.79 s earlier.*0\.29 s after/,
  );
  assert.match(say({ first: 60, complete: 1970 }), /about the same time/);
  assert.match(say({}), /stays empty/);
  assert.match(verdict({ waiting: {}, streaming, browser: {} }), /Not all pages/);
});

test("the shop escapes its data", async () => {
  const { Product } = await import("./Shop");
  const product = { name: "<b>", icon: "", price: 1, text: "" };
  assert.match(await jsxToString(<Product product={product} />), /<h1>&lt;b&gt;<\/h1>/);
});
