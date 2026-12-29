// The parts of the shop. All three pages use the same ones: two of them render on the server,
// the third one in the browser (see "app/index.jsx"). "data-part" tells the race what is there.

export function Frame({ children }) {
  return (
    <>
      <header data-part="frame">
        <b>⛰️ Trailhead</b>
        <span>🛒 0</span>
      </header>
      <main>{children}</main>
    </>
  );
}

export function Product({ product }) {
  return (
    <section class="shop-product" data-part="product">
      <i>{product.icon}</i>
      <div>
        <h1>{product.name}</h1>
        <p>{product.text}</p>
        <b>€{product.price}</b>
      </div>
    </section>
  );
}

export function Reviews({ reviews }) {
  return (
    <section data-part="reviews">
      <h2>Reviews</h2>
      {reviews.map(({ name, stars, text }) => (
        <p>
          <span aria-label={`${stars} of 5 stars`}>{"★".repeat(stars).padEnd(5, "☆")}</span> {text}{" "}
          <small>{name}</small>
        </p>
      ))}
    </section>
  );
}

export function Suggestions({ suggestions }) {
  return (
    <section data-part="suggestions">
      <h2>You may also like</h2>
      <ul>
        {suggestions.map(({ name, icon, price }) => (
          <li>
            <i>{icon}</i>
            {name}
            <b>€{price}</b>
          </li>
        ))}
      </ul>
    </section>
  );
}
