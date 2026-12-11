import sleep from "../@helpers/sleep";

const REVIEWS = [
  { author: "Kim", stars: 5, text: "Grippy on wet rock and still light on the road home." },
  { author: "Sam", stars: 4, text: "Comfortable from the first run. Runs half a size small." },
  { author: "Alex", stars: 5, text: "Survived a muddy 50k without blisters." },
];

/**
 * Team Trust: customer reviews.
 * A slow service takes 3 s to answer, longer than the page waits for it.
 * Served at /micro-frontends/reviews for the demo.
 *
 * @param {import("../types").RouteProps} props
 */
export default async function ({ request }) {
  await sleep(request.query["slow"] ? 3000 : 500);
  const average = REVIEWS.reduce((sum, review) => sum + review.stars, 0) / REVIEWS.length;
  return (
    <div class="mf-reviews">
      <h2>
        Reviews{" "}
        <small>
          <span class="mf-stars">★</span> {average.toFixed(1)} · {REVIEWS.length} reviews
        </small>
      </h2>
      <div class="mf-review-grid">
        {REVIEWS.map((review) => (
          <blockquote>
            <span class="mf-stars" aria-label={`${review.stars} of 5 stars`}>
              {"★".repeat(review.stars)}
              {"☆".repeat(5 - review.stars)}
            </span>
            <p>{review.text}</p>
            <cite>{review.author}</cite>
          </blockquote>
        ))}
      </div>
    </div>
  );
}
