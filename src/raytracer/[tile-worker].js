import { isMainThread, parentPort } from "node:worker_threads";
import { encodePng } from "./png";
import { TILE, renderTile } from "./tracer";

/**
 * Entry point of the worker threads in pool.js. Jeasx only bundles files in brackets for the
 * server, so this file is named like a route. A thread loads only the tracer and the PNG
 * encoder this way, not the page with its layout and JSX runtime.
 */
if (!isMainThread) {
  parentPort?.on("message", ({ id, view, column, row }) => {
    const png = encodePng(renderTile(view, column * TILE, row * TILE), TILE, TILE).toString(
      "base64",
    );
    parentPort?.postMessage({ id, png });
  });
}

/**
 * Called over HTTP, it is not a page.
 * @param {import("../types").RouteProps} props
 */
export default function ({ reply }) {
  reply.status(404);
  return "Not found";
}
