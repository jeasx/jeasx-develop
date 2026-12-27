import { randomBytes, timingSafeEqual } from "node:crypto";
import { readSignedCookie } from "../@helpers/cookies";
import formBody from "../@helpers/formBody";
import Layout from "../Layout";

/**
 * Protects forms against cross-site request forgery (CSRF) with a "signed double-submit
 * cookie": a random token is stored in a signed cookie and repeated in a hidden "_csrf"
 * field of every form. Other sites can't read the cookie, so they can't put the right token
 * into a forged form.
 *
 * The signature alone doesn't stop an attacker who can set cookies for this site, e.g. from
 * a subdomain: they can visit this page to get a genuine token and plant its cookie in the
 * browser of the victim. The "__Host-" prefix prevents that, as browsers only accept such
 * cookies over HTTPS from this very host. With a login, bind the token to the session as well.
 *
 * The root guard (src/[...guard].js) already protects the whole site: it rejects forms from
 * other sites by their "Sec-Fetch-Site" or "Origin" header and needs no token. Tokens are shown here as a use case for signed cookies.
 *
 * Returns the token to put into forms and, for a POST with a missing or wrong token,
 * an error page to answer with.
 *
 * @param {import("../types").RouteProps} props
 * @param {string} path Path of the example, to link back to it.
 */
export default function csrf({ request, reply }, path) {
  // Browsers require HTTPS for the prefix, so plain HTTP (e.g. in development) goes without
  // it and lacks this protection. Behind a proxy, TRUST_PROXY must be set to detect HTTPS.
  const secure = request.protocol === "https";
  const name = secure ? "__Host-csrf" : "csrf";
  let token = readSignedCookie(request, name);
  if (!token) {
    token = randomBytes(32).toString("base64url");
    // "lax", so following a link from another site keeps the token: with "strict",
    // the cookie would be missing and a new token would break forms open in other tabs.
    // The prefix also requires "secure" and the path "/".
    reply.setCookie(name, token, { path: "/", secure, signed: true, sameSite: "lax" });
  }

  if (request.method === "POST") {
    const body = formBody(request);
    if (!isSameToken(String(body["_csrf"] ?? ""), token)) {
      reply.status(403);
      return {
        token,
        rejection: (
          <Layout title="Error 403" robots="noindex">
            <section class="center">
              <h1>Error 403</h1>
              <p class="lead">
                The form was rejected, as its CSRF token is missing or doesn't match.
              </p>
              <a href={path}>Back to the example</a>
            </section>
          </Layout>
        ),
      };
    }
  }

  return { token };
}

/**
 * Compares two tokens in constant time, so response times don't reveal how much of a guess was right.
 *
 * @param {string} actual
 * @param {string} expected
 */
function isSameToken(actual, expected) {
  const a = Buffer.from(actual);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
