import assert from "node:assert/strict";
import { test } from "node:test";
import csrf from "./csrf";

/** Calls csrf() with a stand-in for Fastify, whose signed cookies look like "value.signed". */
function call({ protocol = "https", cookies = {}, token = undefined }) {
  const reply = {
    statusCode: 200,
    cookies: /** @type {{ name: string, value: string, options: object }[]} */ ([]),
    status(code) {
      this.statusCode = code;
    },
    setCookie(name, value, options) {
      this.cookies.push({ name, value, options });
    },
  };
  const request = {
    method: token === undefined ? "GET" : "POST",
    protocol,
    cookies,
    body: { _csrf: token },
    unsignCookie: (cookie) => ({
      valid: cookie.endsWith(".signed"),
      value: cookie.replace(/\.signed$/, ""),
    }),
  };
  const result = csrf(/** @type {any} */ ({ request, reply }), "/signed-cookies");
  return { ...result, status: reply.statusCode, cookies: reply.cookies };
}

test("sets a cookie other hosts can't plant", () => {
  const { token, cookies } = call({});
  assert.equal(cookies.length, 1);
  assert.equal(cookies[0].name, "__Host-csrf");
  assert.equal(cookies[0].value, token);
  // Browsers reject the prefix without these options, or with a domain.
  assert.deepEqual(cookies[0].options, {
    path: "/",
    secure: true,
    signed: true,
    sameSite: "lax",
  });
});

test("works without the prefix over plain HTTP", () => {
  const { cookies } = call({ protocol: "http" });
  assert.equal(cookies[0].name, "csrf");
  assert.equal(call({ protocol: "http", cookies: { csrf: "a.signed" }, token: "a" }).status, 200);
});

test("accepts only the token of the cookie", () => {
  const cookies = { "__Host-csrf": "a.signed" };
  assert.equal(call({ cookies, token: "a" }).rejection, undefined);
  assert.equal(call({ cookies, token: "b" }).status, 403);
  assert.equal(call({ cookies, token: "" }).status, 403);
  assert.equal(call({ cookies: { "__Host-csrf": "a.edited" }, token: "a" }).status, 403);
});

test("rejects a genuine token planted without the prefix", () => {
  const { status, rejection } = call({ cookies: { csrf: "a.signed" }, token: "a" });
  assert.equal(status, 403);
  assert.ok(rejection);
});
