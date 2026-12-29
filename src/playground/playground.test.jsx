import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import compile from "./compile";
import { EXAMPLES } from "./examples";
import Sandbox from "./Sandbox";
import run from "./worker/run";

/** Only runs code of this file and of the examples: run() doesn't isolate anything. */
const render = async (code) => {
  const chunks = [];
  for await (const chunk of run(compile(code))) {
    chunks.push(chunk);
  }
  return chunks;
};

/** The examples take their time on purpose, so their timers run faster here. */
const FASTER = "const setTimeout = (callback, ms) => globalThis.setTimeout(callback, ms / 50);";

for (const { id, code } of EXAMPLES) {
  test(`renders the example "${id}"`, async () => {
    assert.match((await render(FASTER + code)).join(""), /^<[a-z]/);
  });
}

test("streams a chunk for each item of a generator", async () => {
  const chunks = await render(`
    async function* Items() {
      yield <li>1</li>;
      await new Promise((resolve) => setTimeout(resolve, 10));
      yield <li>2</li>;
    }
    export default () => <ul><Items /></ul>;
  `);
  assert.ok(chunks.length > 1);
  assert.equal(chunks.join(""), "<ul><li>1</li><li>2</li></ul>");
});

test("renders an element and allows await outside of functions", async () => {
  assert.deepEqual(await render("const n = await 1; export default <b>{n}</b>;"), ["<b>1</b>"]);
});

test("explains what is wrong", async () => {
  assert.throws(() => compile("const a = <b>;"), /\(1:\d+\)/);
  await assert.rejects(render("const a = 1;"), /export default/);
  await assert.rejects(render('import fs from "node:fs"; export default fs;'), /Can't import/);
  await assert.rejects(render("export default () => { throw new Error('Oops'); };"), /Oops/);
});

test("stops endless output", async () => {
  const endless = `
    async function* Endless() { while (true) { await null; yield "x"; } }
    export default Endless;
  `;
  await assert.rejects(render(endless), /Stopped/);
});

test("code can't leave the script element of the sandbox", async () => {
  const markup = await jsxToString(
    <Sandbox frame="https://a.b/f.js" worker="https://a.b/w.js" code="'</script><h1>'" />,
  );
  assert.equal(markup.match(/<\/script>/g).length, 2);
  assert.match(markup, /default-src &#39;none&#39;|default-src 'none'/);
});
