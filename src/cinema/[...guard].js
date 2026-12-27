import { createServerStore } from "./store/server";

/**
 * Puts the server store into `this`, where the route and all components
 * (e.g. the async <SeatRow>) find it.
 *
 * @this {import("./store/server").ServerContext}
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  // Static files like index.css need no cookie.
  if (reply.file) {
    return;
  }
  // The pages depend on a cookie, so caches must not hand them to other visitors.
  reply.header("cache-control", "private, no-store");
  this.store = createServerStore(request, reply);
}
