// Renders the shop in the browser, like many apps do: first the frame, then each part as soon
// as its data has arrived. All requests start at once, so it's as fast as it can be.
import { jsxToString } from "jsx-async-runtime";
import { Frame, Product, Reviews, Suggestions } from "../Shop";

const PARTS = { product: Product, reviews: Reviews, suggestions: Suggestions };

document.body.innerHTML = await jsxToString(
  <Frame>
    {Object.keys(PARTS).map((source) => (
      <div id={source} />
    ))}
  </Frame>,
);

await Promise.all(
  Object.entries(PARTS).map(async ([source, Part]) => {
    const query = new URLSearchParams(location.search);
    query.set("source", source);
    const response = await fetch(`/rendering-race/data?${query}`);
    const data = await response.json();
    /** @type {HTMLElement} */ (document.getElementById(source)).outerHTML = await jsxToString(
      <Part {...data} />,
    );
  }),
);
