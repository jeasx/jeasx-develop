/**
 * Sends a request to the API and shows the answer, or the error if there is none
 * (e.g. the network is down). The button works again in any case.
 *
 * @param {{ method?: string, body?: string }} command
 * @param {{ button: HTMLButtonElement, output: HTMLElement, status: HTMLElement,
 *   headers: HTMLElement, json: HTMLElement }} elements
 */
export default async function runCommand({ method, body }, elements) {
  const { button, output, status, headers, json } = elements;
  button.disabled = true;
  try {
    const response = await fetch("books", {
      method,
      body,
      headers: body ? { "content-type": "application/json" } : {},
    });
    const answer = JSON.stringify(await response.json(), null, 2);
    const allow = response.headers.get("allow");
    status.textContent = `${response.status} ${response.statusText}`;
    headers.textContent = allow ? `Allow: ${allow}` : "";
    json.textContent = answer;
    // Colors the status by its class: 2xx green, 4xx orange.
    output.dataset.status = String(response.status)[0];
  } catch (error) {
    status.textContent = "Request failed";
    headers.textContent = error.message;
    json.textContent = "";
    output.dataset.status = "error";
  } finally {
    output.hidden = false;
    button.disabled = false;
  }
}
