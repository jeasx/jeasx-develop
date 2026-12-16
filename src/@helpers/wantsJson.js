/**
 * Tells a form sent with fetch from a plain form submission. Pages which also work without
 * JavaScript accept the same POST both ways: a script saving a change in the background
 * asks for JSON (see postForm in "./isomorphic.js") and gets a short answer, a plain form
 * is answered with a redirect (303), so a reload doesn't send it again.
 *
 * Browsers never ask for JSON when they submit a form, so checking for it is enough here.
 * To pick between several formats a client may want, parse the weights of the header
 * (see "src/response/negotiate.js").
 *
 * @param {import("fastify").FastifyRequest} request
 */
export default function wantsJson(request) {
  return request.headers.accept?.includes("application/json") ?? false;
}
