import { load } from "./data";
import Document from "./Document";
import { Frame, Product, Reviews, Suggestions } from "./Shop";

/**
 * Loads the same data at the same time, but doesn't wait for it: JSX awaits the promises, and
 * everything in front of them is already on its way to the browser.
 *
 * @this {import("./[...guard]").RaceContext}
 */
export default function () {
  const product = load("product", this.settings);
  const reviews = load("reviews", this.settings);
  const suggestions = load("suggestions", this.settings);
  return (
    <Document>
      <Frame>
        {product.then((product) => (
          <Product product={product} />
        ))}
        {reviews.then((reviews) => (
          <Reviews reviews={reviews} />
        ))}
        {suggestions.then((suggestions) => (
          <Suggestions suggestions={suggestions} />
        ))}
      </Frame>
    </Document>
  );
}
