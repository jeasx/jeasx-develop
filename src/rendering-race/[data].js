import { isSource, load } from "./data";

/**
 * The data of one part as JSON, for the page which renders in the browser.
 *
 * @this {import("./[...guard]").RaceContext}
 * @param {import("../types").RouteProps} props
 */
export default async function ({ request, reply }) {
  const source = request.query["source"];
  if (!isSource(source)) {
    reply.status(404);
    return {};
  }
  return { [source]: await load(source, this.settings) };
}
