import { jsxToString } from "jsx-async-runtime";
import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../../@helpers/testServer";
import Page from "../[index]";
import { createServerStore } from "./server";

const app = testServer(async ({ request, reply }) => {
  const store = createServerStore(request, reply);
  if (request.method === "POST") {
    return store.apply(/** @type {any} */ (request.body));
  }
  if (request.url === "/seats") {
    return store.seats("A");
  }
  const context = /** @type {any} */ ({ request, reply, store });
  const page = await Page.call(context);
  // The page is streamed, so from here on cookies can't be set anymore.
  reply.setCookie = () => assert.fail("The headers are sent already.");
  return { html: await jsxToString.call(context, page) };
});

/** Sends forms one after another and returns the cookies the browser has afterwards. */
async function send(...forms) {
  /** @type {Record<string, string>} */
  let cookies = {};
  for (const payload of forms) {
    const response = await app.inject({ method: "POST", url: "/", payload, cookies });
    response.cookies.forEach(({ name, value }) => (cookies = { [name]: value }));
  }
  return cookies;
}

test("accepts seats only by their exact id", async (t) => {
  // Other guests book seats over time, so keep the clock still.
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  const seats = (await app.inject("/seats")).json();
  const free = seats.find(({ status }) => status === "free").id;
  for (const { id } of seats) {
    const number = id.slice(1);
    for (const seat of [`A0${number}`, `A${number}.0`, `A${number}.0000`, `A ${number}`]) {
      assert.deepEqual(await send({ seat }), {}, `${seat} was accepted`);
    }
  }
  const cookies = await send({ seat: free }, { book: "1" });
  assert.match(decodeURIComponent(cookies.cinema), new RegExp(`"booked".*"${free}"`));
});

test("shows the message after booking only once", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 0 });
  const seats = (await app.inject("/seats")).json();
  const free = seats.find(({ status }) => status === "free").id;
  let cookies = await send({ seat: free }, { book: "1" });

  const first = await app.inject({ url: "/", cookies });
  assert.match(first.json().html, new RegExp(`Booked ${free}`));
  assert.equal(first.cookies.length, 1);
  cookies = { cinema: first.cookies[0].value };

  const second = await app.inject({ url: "/", cookies });
  assert.doesNotMatch(second.json().html, new RegExp(`Booked ${free}`));
  assert.match(second.json().html, new RegExp(`Your booked seats: ${free}`));
});
