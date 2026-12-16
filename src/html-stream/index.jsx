// The same Demo component as on the server, rendered in the browser with jsxToStream:
// streamInto updates the element after every chunk, so the fragments show while they arrive.

import streamInto from "../@helpers/streamInto";
import Demo from "./Demo";

// Module scripts run once the page is parsed, so the target is there already.
// The page passes the fragment path; the browser fetches it from the site it was loaded from.
const target = document.getElementById("hs-target");
const url = new URL(target.dataset.path, location.origin).href;
streamInto(target, <Demo url={url} now={() => performance.now()} />);
