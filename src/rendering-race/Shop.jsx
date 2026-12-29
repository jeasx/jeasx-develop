// The parts of the shop. All three pages use the same ones: two of them render on the server,
// the third one in the browser (see "app/index.jsx"). "data-part" tells the race what is there.
// The components await their data, so they take a promise as well as data which is already there.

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

export async function Product({ product }) {
  const { icon, name, text, price } = await product;
  return (
    <section class="shop-product" data-part="product">
      <i>{icon}</i>
      <div>
        <h1>{name}</h1>
        <p>{text}</p>
        <b>€{price}</b>
      </div>
    </section>
  );
}

export async function Reviews({ reviews }) {
  return (
    <section data-part="reviews">
      <h2>Reviews</h2>
      {(await reviews).map(({ name, stars, text }) => (
        <p>
          <span aria-label={`${stars} of 5 stars`}>{"★".repeat(stars).padEnd(5, "☆")}</span> {text}{" "}
          <small>{name}</small>
        </p>
      ))}
    </section>
  );
}

export async function Suggestions({ suggestions }) {
  return (
    <section data-part="suggestions">
      <h2>You may also like</h2>
      <ul>
        {(await suggestions).map(({ name, icon, price }) => (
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
