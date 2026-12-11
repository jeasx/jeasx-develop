import sleep from "../@helpers/sleep";

const ITEMS = [
  { name: "Merino running socks", price: 19 },
  { name: "Trail cap", price: 29 },
];

/**
 * Team Checkout: the mini basket in the page header.
 * An empty basket answers "204 No Content", so the page shows nothing in its place.
 * Served at /micro-frontends/basket for the demo.
 *
 * @param {import("../types").RouteProps} props
 */
export default async function ({ request }) {
  await sleep(150);
  if (request.query["empty"]) {
    return new Response(null, { status: 204 });
  }
  const total = ITEMS.reduce((sum, item) => sum + item.price, 0);
  return (
    <details class="mf-basket">
      <summary>
        <span class="mf-cart">
          🛒<b>{ITEMS.length}</b>
        </span>
        €{total}
      </summary>
      <div class="mf-basket-panel">
        <ul>
          {ITEMS.map((item) => (
            <li>
              {item.name} <span>€{item.price}</span>
            </li>
          ))}
        </ul>
        <a href="">Go to checkout →</a>
      </div>
    </details>
  );
}
