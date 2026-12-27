import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../../@helpers/testServer";
import { createServerStore } from "./server";

// Encoded in the cookie, each of these characters takes up to six bytes.
const LONG = "ä".repeat(70);

const app = testServer(async ({ request, reply }) => {
  const store = createServerStore(request, reply);
  const changed = request.method === "POST" ? store.apply(/** @type {any} */ (request.body)) : [];
  const tasks = await Promise.all(["todo", "doing", "done"].map((status) => store.tasks(status)));
  return { changed, tasks: tasks.flat() };
});

/** Sends forms one after another like a browser, which keeps the cookie. */
async function send(...forms) {
  /** @type {Record<string, string>} */
  let cookies = {};
  let result;
  for (const payload of forms) {
    const response = await app.inject({ method: "POST", url: "/kanban/api", payload, cookies });
    response.cookies.forEach(({ name, value }) => (cookies = { [name]: value }));
    result = response.json();
  }
  // What the next page shows is what was really stored.
  const { tasks } = (await app.inject({ url: "/kanban", cookies })).json();
  return { ...result, cookies, tasks, titles: tasks.map(({ title }) => title) };
}

const add = (count) => Array.from({ length: count }, (_, i) => ({ title: `${i} ${LONG}` }));

test("drops the oldest cards when the cookie is full", async () => {
  const { titles, changed } = await send(...add(20));
  assert.ok(titles.length < 20);
  assert.ok(titles.includes(`19 ${LONG}`));
  assert.ok(!titles.includes(`0 ${LONG}`));
  assert.ok(changed.includes("todo"));
});

test("tells which columns lost a card", async () => {
  // The oldest card of the default board is done, so making room changes that column, too.
  let count = 0;
  let result;
  do {
    result = await send(...add(++count));
  } while (result.titles.includes("Write a JSX component"));
  assert.ok(result.changed.includes("todo"));
  assert.ok(result.changed.includes("done"));
});

test("keeps a card which is moved while the cookie is full", async () => {
  const { cookies, tasks } = await send(...add(20));
  const { id, status } = tasks[0];
  assert.equal(status, "todo");
  const response = await app.inject({
    method: "POST",
    url: "/kanban/api",
    payload: { id, to: "doing" },
    cookies,
  });
  assert.ok(response.json().tasks.some((task) => task.id === id && task.status === "doing"));
});
