import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import page from "./[index]";

const pages = testServer(async (props) =>
  jsxToString.call(props, await page(/** @type {any} */ (props))),
);

test("only links to the places, so crawlers don't compute one view after another", async () => {
  const { body } = await pages.inject("/mandelbrot?x=-1&y=0.25&zoom=64&renderer=browser");
  const explorer = body.slice(body.indexOf('<section class="mb-explorer"'));
  const links = [...explorer.slice(0, explorer.indexOf("</section>")).matchAll(/<a [^>]*href="/g)];
  assert.equal(links.length, 5);
  // Zooms out, and stays with the renderer.
  assert.match(
    explorer,
    /name="x" value="-1"[^>]*><input[^>]*name="y" value="0.25"[^>]*><input[^>]*name="zoom" value="16"[^>]*><input[^>]*name="renderer" value="browser"/,
  );
});
