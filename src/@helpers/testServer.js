import fastify from "fastify";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

/**
 * The configuration of the site, loaded like Jeasx does. A normal import would make the file
 * part of the TypeScript project, whose root is "src" (see node_modules/jeasx/tsconfig.json).
 */
export const config = (await import(pathToFileURL(resolve("jeasx.config.js")).href)).default;

/**
 * A Fastify server for tests with the options and plugins of jeasx.config.js (cookies, forms),
 * which answers every request with the given guard or route. Call it with `inject()`, so no
 * port is needed. Props returned by a guard are sent as JSON.
 *
 * @param {(props: import("../types").RouteProps) => any} route
 */
export default function testServer(route) {
  /** @type {import("fastify").FastifyServerOptions} */
  const options = { ...config.FASTIFY_SERVER_OPTIONS(), logger: false };
  const app = fastify(options);
  config.FASTIFY_SERVER(app);
  // Jeasx adds the path without the query.
  app.decorateRequest("path", "");
  app.addHook("onRequest", async (request) => {
    request.path = request.url.split("?")[0];
  });
  app.all("*", async (request, reply) => (await route({ request, reply })) ?? null);
  return app;
}
