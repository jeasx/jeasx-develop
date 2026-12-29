import { load } from "./data";
import Document from "./Document";
import { Frame, Product, Reviews, Suggestions } from "./Shop";

/**
 * Loads the same data at the same time, but doesn't wait for it: each component awaits its own
 * promise, and everything in front of it is already on its way to the browser.
 *
 * @this {import("./[...guard]").RaceContext}
 */
export default function () {
  return (
    <Document>
      <Frame>
        <Product product={load("product", this.settings)} />
        <Reviews reviews={load("reviews", this.settings)} />
        <Suggestions suggestions={load("suggestions", this.settings)} />
      </Frame>
    </Document>
  );
}
