import csrf from "./csrf";

/**
 * Protects all forms of this example against cross-site request forgery (CSRF)
 * with a "signed double-submit cookie" (see "./csrf.jsx" for how it works).
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  // Static files like index.css need no token.
  if (reply.file) {
    return;
  }

  // The pages contain the token and the notes of a visitor, so caches must not keep them.
  reply.header("cache-control", "private, no-store");

  const { token, rejection } = csrf({ request, reply }, "/signed-cookies");
  if (rejection) {
    return rejection;
  }

  // Routes below receive the token as prop to put it into their forms.
  return { csrfToken: token };
}
