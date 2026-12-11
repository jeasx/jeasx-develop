// The same Demo component as on the server, rendered in the browser with jsxToStream:
// each chunk is sent as soon as it arrives, and the page is updated after every chunk.

import { jsxToStream } from "jsx-async-runtime";
import Demo from "./Demo";

// Module scripts run once the page is parsed, so the target is there already.
// The page passes the fragment path; the browser fetches it from the site it was loaded from.
render(document.getElementById("hs-target"));

async function render(target) {
  const url = new URL(target.dataset.path, location.origin).href;
  let markup = "";
  const reader = jsxToStream(
    <Demo url={url} now={() => performance.now()} />,
  ).getReader();
  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }
    // The markup so far may end inside an element: the HTML parser closes it,
    // so the page shows everything that has arrived.
    markup += value;
    target.innerHTML = markup;
  }
}
