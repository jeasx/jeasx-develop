import assert from "node:assert/strict";
import { test } from "node:test";
import guard from "./[...guard]";
import testServer from "./@helpers/testServer";

/**
 * A server started with the given TRUST_PROXY. The variable is only set for a moment, as Bun
 * runs all test files in the same process.
 */
function serverBehindProxy(trustProxy) {
  const { TRUST_PROXY, VERCEL } = process.env;
  delete process.env.VERCEL;
  process.env.TRUST_PROXY = trustProxy;
  try {
    return testServer(({ request }) => ({ ip: request.ip }));
  } finally {
    restore("TRUST_PROXY", TRUST_PROXY);
    restore("VERCEL", VERCEL);
  }
}

/** Assigning undefined would set a variable to the text "undefined". */
function restore(name, value) {
  if (value === undefined) {
    delete process.env[name];
  } else {
    process.env[name] = value;
  }
}

/** The address Fastify sees for a request with the given header, sent by a proxy at 10.0.0.1. */
async function clientIp(trustProxy, forwardedFor) {
  const response = await serverBehindProxy(trustProxy).inject({
    url: "/",
    remoteAddress: "10.0.0.1",
    headers: { "x-forwarded-for": forwardedFor },
  });
  return response.json().ip;
}

test("sends security headers, also when rejecting a request", async () => {
  const app = testServer((props) => guard.call({}, props));
  for (const site of ["same-origin", "cross-site"]) {
    const { headers, statusCode } = await app.inject({
      method: "POST",
      url: "/",
      headers: { "sec-fetch-site": site },
    });
    assert.equal(statusCode, site === "cross-site" ? 403 : 200);
    assert.equal(headers["x-content-type-options"], "nosniff");
    assert.equal(headers["x-frame-options"], "SAMEORIGIN");
    assert.equal(headers["referrer-policy"], "strict-origin-when-cross-origin");
  }
});

test("ignores forged addresses in X-Forwarded-For", async () => {
  // The visitor sent "1.1.1.1", the proxy added the real address "2.2.2.2".
  assert.equal(await clientIp("true", "1.1.1.1, 2.2.2.2"), "2.2.2.2");
  assert.equal(await clientIp("10.0.0.0/8", "1.1.1.1, 2.2.2.2"), "2.2.2.2");
  // A second proxy added the address of the first one.
  assert.equal(await clientIp("true", "1.1.1.1, 2.2.2.2, 10.0.0.2"), "2.2.2.2");
  assert.equal(await clientIp("10.0.0.1, 3.3.3.3", "1.1.1.1, 2.2.2.2, 3.3.3.3"), "2.2.2.2");
});

test("trusts no other addresses", async () => {
  for (const value of ["", "false", "192.168.0.1"]) {
    assert.equal(await clientIp(value, "1.1.1.1"), "10.0.0.1");
  }
  await assert.rejects(clientIp("yes", "1.1.1.1"), /invalid IP address/);
});
