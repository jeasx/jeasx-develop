import Document from "./Document";
import { toQuery } from "./settings";

/**
 * Sends an empty page at once. A script renders everything in the browser.
 *
 * @this {import("./[...guard]").RaceContext}
 */
export default function () {
  return <Document script={`/rendering-race/script${toQuery(this.settings)}`} />;
}
