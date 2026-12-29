import { load } from "./data";
import Document from "./Document";
import { Frame, Product, Reviews, Suggestions } from "./Shop";

/**
 * Loads everything first, so the first byte is sent once the slowest data is there.
 *
 * @this {import("./[...guard]").RaceContext}
 */
export default async function () {
  const [product, reviews, suggestions] = await Promise.all([
    load("product", this.settings),
    load("reviews", this.settings),
    load("suggestions", this.settings),
  ]);
  return (
    <Document>
      <Frame>
        <Product product={product} />
        <Reviews reviews={reviews} />
        <Suggestions suggestions={suggestions} />
      </Frame>
    </Document>
  );
}
