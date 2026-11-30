import Layout from "../Layout";
import planetData from "./planet-data";

export default function () {
  return (
    <Layout
      title="Asynchronous JSX components in the browser"
      description="Render asynchronous JSX components in the browser with jsx-async-runtime."
      css="/client-jsx/index.css"
      script="/client-jsx/index.js"
    >
      <h1>Asynchronous JSX components in the browser</h1>
      <p class="lead">
        The JSX components from the server also render in the browser:{" "}
        <a href="https://github.com/jeasx/jsx-async-runtime">jsx-async-runtime</a> turns them into
        an HTML string, without a virtual DOM or hydration.
      </p>
      <p>
        Pick some planets: each one is an async component that fetches its own data from a slow API,
        and all of them load in parallel before the markup is rendered right in your browser.
      </p>
      <form id="planet-form">
        <fieldset class="planet-picker">
          <legend>Planets</legend>
          {planetData.map(({ name }) => (
            <label>
              <input type="checkbox" name="planet" value={name} checked />
              {name}
            </label>
          ))}
        </fieldset>
        <button class="btn btn-primary" type="submit">
          Launch
        </button>
      </form>
      <div id="planets" aria-live="polite"></div>
    </Layout>
  );
}
