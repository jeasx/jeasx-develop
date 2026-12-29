import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import index from "./[index]";
import script from "./[sw.js]";
import sync from "./[sync]";
import Notes from "./Notes";
import { DEFAULT_NOTES, reduce, toChange } from "./state";

const note = (id, text = id) => ({ id, text, color: "pink" });

test("adds and removes notes", () => {
  const notes = reduce([note("a")], note("b"));
  assert.deepEqual(notes, [note("b"), note("a")]);
  assert.deepEqual(reduce(notes, { remove: "a" }), [note("b")]);
});

test("applying the same changes again gives the same notes", () => {
  const changes = [note("b"), note("c"), { remove: "b" }, { remove: "a" }];
  const once = changes.reduce(reduce, [note("a")]);
  assert.deepEqual(once, [note("c")]);
  assert.deepEqual(changes.reduce(reduce, once), once);
});

test("ignores changes which make no sense", () => {
  const notes = [note("a")];
  const changes = [null, 1, "text", [], {}, note("b", " "), note("b; color: red"), { remove: {} }];
  for (const change of changes) {
    assert.deepEqual(reduce(notes, change), notes);
  }
  assert.equal(toChange({ text: " \r\n " }), undefined);
  assert.equal(reduce([], { ...note("a"), color: "red" })[0].color, "yellow");
});

test("syncs changes and keeps all notes which fit into the cookie", async () => {
  const app = testServer(sync);
  const changes = Array.from({ length: 20 }, (_, i) => note(`n${i}`, "äöü".repeat(50)));
  const response = await app.inject({ method: "POST", url: "/offline/sync", payload: { changes } });
  const notes = response.json();
  assert.equal(notes[0].id, "n19");
  assert.ok(notes.length > 1 && notes.length < 20);

  // The answer has to match the cookie, otherwise notes would vanish with the next request.
  const [{ name, value }] = response.cookies;
  const next = await app.inject({
    method: "POST",
    url: "/offline/sync",
    payload: { changes: [] },
    cookies: { [name]: value },
  });
  assert.deepEqual(next.json(), notes);
  assert.equal(next.cookies.length, 0);
  assert.equal((await app.inject("/offline/sync")).statusCode, 405);
});

test("restores the notes of the service worker if the cookie is gone", async () => {
  const app = testServer(sync);
  const post = (payload, cookies = {}) =>
    app.inject({ method: "POST", url: "/offline/sync", payload, cookies });

  const restored = await post({ notes: [note("b"), note("a")], changes: [note("c")] });
  assert.deepEqual(restored.json(), [note("c"), note("b"), note("a")]);
  // An empty list is no reason to bring back the first notes.
  assert.deepEqual((await post({ notes: [], changes: [] })).json(), []);
  assert.deepEqual((await post({ changes: [] })).json(), DEFAULT_NOTES);

  // A valid cookie wins, and one signed with another secret counts as missing.
  const [{ name, value }] = restored.cookies;
  const stale = { notes: [note("old")], changes: [] };
  assert.deepEqual((await post(stale, { [name]: value })).json(), restored.json());
  assert.deepEqual((await post(stale, { [name]: `${value}x` })).json(), [note("old")]);

  // The service worker only keeps its changes if the answer is an error.
  assert.equal((await post([note("a")])).statusCode, 400);
});

test("works without a service worker", async () => {
  const response = await testServer(index).inject({
    method: "POST",
    url: "/offline",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    payload: "text=Hello&color=green",
  });
  assert.equal(response.statusCode, 303);
  assert.equal(response.headers.location, "/offline");
  assert.match(response.cookies[0].value, /"text":"Hello","color":"green"/);
});

test("passes the page and its files to the service worker", async () => {
  const { body, headers } = await testServer((props) => script.call(props, props)).inject(
    "/offline/sw.js",
  );
  assert.equal(headers["service-worker-allowed"], "/offline");
  assert.match(String(headers["content-type"]), /^text\/javascript/);

  const [first] = body.split("\n");
  const { head, tail, assets } = JSON.parse(first.slice("self.offline = ".length, -1));
  assert.match(head, /<base href="\/offline\/"\/>/);
  assert.match(tail, /<\/html>$/);
  for (const path of ["/index.css", "/offline/index.css", "/offline/index.js", "/favicon.svg"]) {
    assert.ok(assets.includes(path), path);
  }
});

test("marks notes the server doesn't know yet", async () => {
  const markup = await jsxToString(
    <Notes notes={[note("a"), ...DEFAULT_NOTES]} outbox={[note("a"), { remove: "b" }]} worker />,
  );
  assert.equal(markup.match(/Only on this device/g).length, 1);
  assert.match(markup, /2 changes wait/);
});
