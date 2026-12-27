import assert from "node:assert/strict";
import { test } from "node:test";
import sharp from "sharp";
import { convert, detectFormat } from "./convert";

const image = () => sharp({ create: { width: 8, height: 8, channels: 3, background: "red" } });
const SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"></svg>`;

function form(content) {
  const data = new FormData();
  data.set("upload", new File([content], "image.png"));
  Object.entries({ format: "webp", size: "160", rotate: "0", strategy: "centre" }).forEach(
    ([name, value]) => data.set(name, value),
  );
  return data;
}

test("detects all accepted formats", async () => {
  for (const format of /** @type {const} */ (["jpeg", "png", "webp", "gif", "tiff", "avif"])) {
    const detected = detectFormat(await image().toFormat(format).toBuffer());
    assert.equal(detected, format === "avif" ? "heif" : format);
  }
});

test("keeps SVG and unknown files away from sharp", async () => {
  assert.equal(detectFormat(Buffer.from(SVG)), undefined);
  assert.equal(detectFormat(Buffer.from(`<?xml version="1.0"?>${SVG}`)), undefined);
  assert.equal(detectFormat(Buffer.from("%PDF-1.7")), undefined);
  assert.equal(detectFormat(Buffer.alloc(0)), undefined);
  await assert.rejects(convert(form(SVG)), { status: 400 });
  // Starts like a PNG, but isn't one.
  await assert.rejects(convert(form(`\x89PNG\r\n\x1a\n${SVG}`)), { status: 400 });
});

test("converts an image", async () => {
  const { original, result } = await convert(form(await image().png().toBuffer()));
  assert.equal(original.format, "png");
  assert.deepEqual([result.format, result.width, result.height], ["webp", 160, 160]);
});
