import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import page from "./[index]";

const pages = testServer(async (props) =>
  jsxToString.call(props, await page(/** @type {any} */ (props))),
);

test("has no links to other views, so crawlers don't trace one after another", async () => {
  const { body } = await pages.inject("/raytracer?angle=0&samples=4&renderer=browser");
  const studio = body.slice(body.indexOf('<section class="rt-studio"'), body.indexOf("</section>"));
  assert.doesNotMatch(studio, /<a\s/);
  const angles = [...studio.matchAll(/<button name="angle" value="(\d+)"/g)].map(([, a]) => a);
  assert.deepEqual(angles, ["330", "30"]);
  // The camera keeps the quality and the renderer.
  const camera = studio.slice(studio.indexOf("<form"), studio.indexOf("</form>"));
  assert.match(camera, /name="samples" value="4"/);
  assert.match(camera, /name="renderer" value="browser"/);
});
