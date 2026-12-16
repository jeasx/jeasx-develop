import { html } from "jsx-async-runtime";

/**
 * Embeds data as JSON in a script element, e.g. the initial state for a browser script:
 * `<script type="application/json" id="state">{jsonScript(state)}</script>`.
 *
 * The content of a script element isn't escaped, so the JSON must be passed with html().
 * Then a string like "</script><script>alert(1)</script>" in the data would end the element
 * and run code. Escaping every "<" as \u003c keeps the JSON valid and the element closed.
 *
 * Read it in the browser with `JSON.parse(document.getElementById("state").textContent)`.
 *
 * @param {unknown} data `undefined` becomes null, as it has no JSON form.
 */
export default function jsonScript(data) {
  return html(JSON.stringify(data ?? null).replaceAll("<", "\\u003c"));
}
