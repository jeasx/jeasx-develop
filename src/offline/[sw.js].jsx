import { html, jsxToString } from "jsx-async-runtime";
import hashedPath from "../@helpers/hashedPath";
import Shell from "./Shell";
import { PATH } from "./state";

const SLOT = "<!-- notes -->";

/**
 * The script of the service worker. The browser looks for a new version at the URL which was
 * registered, so it must not contain a hash. This route adds what only the server knows:
 *
 * - head and tail: the rendered page around the notes
 * - assets: the (hashed) files the page loads
 *
 * A build which changes any of it also changes this script, so browsers install it again.
 *
 * @this {import("../types").ThisContext}
 * @param {import("../types").RouteProps} props
 */
export default async function ({ reply }) {
  // The layout builds its URLs from the path of the request, which has to be the one of the page.
  const context = Object.create(this, { request: { value: { path: PATH } } });
  const page = await jsxToString.call(context, <Shell>{html(SLOT)}</Shell>);
  const [head, tail] = page.split(SLOT);
  const assets = Array.from(
    page.matchAll(/<(?:link|script|img) [^>]*?(?:href|src)="(\/[^"]+)"/g),
    // Compared with the paths of requests, so write them the same way: Bun returns "/./github.svg".
    ([, path]) => new URL(path, "http://localhost").pathname,
  );

  reply.header("content-type", "text/javascript; charset=utf-8");
  reply.header("cache-control", "no-cache");
  // By default, a service worker only controls pages below its folder, i.e. "/offline/".
  reply.header("service-worker-allowed", PATH);
  return [
    `self.offline = ${JSON.stringify({ head, tail, assets })};`,
    `importScripts(${JSON.stringify(hashedPath("/offline/worker/index.js"))});`,
  ].join("\n");
}
