import sleep from "../@helpers/sleep";

const PRODUCTS = [
  { icon: "🧦", name: "Merino running socks", price: 19 },
  { icon: "🎒", name: "Hydration vest", price: 89 },
  { icon: "🔦", name: "Headlamp 400 lm", price: 49 },
  { icon: "🧢", name: "Trail cap", price: 29 },
];

/**
 * Team Inspire: recommendations, computed one by one.
 * Each card is flushed as soon as it is ready, so the page embedding the fragment
 * with streamHtml(response.body) shows the cards while they stream in.
 * Served at /micro-frontends/recommendations for the demo.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ request }) {
  if (request.query["broken"]) {
    return new Response("Recommendation engine is down.", {
      status: 500,
      headers: { "content-type": "text/plain; charset=utf-8" },
    });
  }
  return (
    <div class="mf-recommendations">
      <h2>Runners also bought</h2>
      <ul>
        <Cards />
      </ul>
    </div>
  );
}

async function* Cards() {
  for (const product of PRODUCTS) {
    await sleep(300);
    yield (
      <li>
        <span class="mf-icon">{product.icon}</span>
        {product.name}
        <strong>€{product.price}</strong>
      </li>
    );
  }
}
