import Layout from "../Layout";
import Calculator from "./Calculator";
import { DEFAULT_PACE } from "./pace";

/** @param {import("../types").RouteProps} props */
export default function ({ request }) {
  const query = /** @type {Record<string, unknown>} */ (request.query ?? {});
  const minutes = typeof query.minutes === "string" ? query.minutes : DEFAULT_PACE.minutes;
  const seconds = typeof query.seconds === "string" ? query.seconds : DEFAULT_PACE.seconds;

  return (
    <Layout
      title="Pace calculator"
      description="Convert a running pace per kilometer to km/h and estimated times for common race distances."
      css="/pace/index.css"
      script="/pace/index.js"
    >
      <h1>Pace calculator</h1>
      <p class="lead">
        Enter your pace per kilometer to see your speed in km/h and estimated finish times for
        common race distances.
      </p>
      <p>
        The same JSX component and calculations run on the server and in your browser. Results
        update as you type; without JavaScript, submit the form to calculate them on the server.
      </p>
      <Calculator minutes={minutes} seconds={seconds} />
    </Layout>
  );
}
