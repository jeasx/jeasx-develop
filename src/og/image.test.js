import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import image from "./[image]";
import { cardText } from "./Card";

test("cardText drops characters XML doesn't allow", () => {
  assert.equal(cardText("a\x01b\x00c\uffff\ud800d", 80), "abcd");
  assert.equal(cardText("Ünïcode 😀\n<b>", 80), "Ünïcode 😀\n<b>");
  assert.equal(cardText("abc", 2), "ab");
  assert.equal(cardText(undefined, 80), "");
});

test("renders titles with control characters", async () => {
  const app = testServer(image);
  for (const title of ["%01", "a%01b", "%EF%BF%BF"]) {
    const { statusCode, headers } = await app.inject(`/og/image?title=${title}`);
    assert.equal(statusCode, 200);
    assert.equal(headers["content-type"], "image/png");
  }
});
