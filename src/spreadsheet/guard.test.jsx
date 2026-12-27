import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import guard from "./[...guard]";
import { COLS, ROWS } from "./grid";
import Sheet from "./Sheet";

const app = testServer(guard);
const JSON_ONLY = { accept: "application/json" };

/** Every cell holds a long text, which is too much for a cookie. */
const FULL = Object.fromEntries(
  COLS.flatMap((col) => ROWS.map((row) => [`${col}${row}`, "ä".repeat(100)])),
);

const post = (payload, headers = {}) =>
  app.inject({ method: "POST", url: "/spreadsheet", payload, headers });

test("saves a sheet", async () => {
  const background = await post({ A1: "1" }, JSON_ONLY);
  assert.equal(background.statusCode, 204);
  assert.equal(background.cookies.length, 1);
  assert.equal((await post({ A1: "1" })).statusCode, 303);
});

test("reports a sheet which is too large to be saved", async () => {
  const background = await post(FULL, JSON_ONLY);
  assert.equal(background.statusCode, 413);
  assert.equal(background.cookies.length, 0);

  // Without JavaScript, the page shows the sheet as it was sent.
  const form = await post(FULL);
  assert.equal(form.statusCode, 413);
  assert.deepEqual(form.json(), { cells: FULL, unsaved: true });
});

test("shows the message only if saving failed", async () => {
  const render = (unsaved) => jsxToString(<Sheet cells={{}} values={{}} unsaved={unsaved} />);
  assert.match(await render(false), /class="[^"]*unsaved" role="alert" hidden/);
  assert.doesNotMatch(await render(true), /class="[^"]*unsaved" role="alert" hidden/);
});
