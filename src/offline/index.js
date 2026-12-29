// The page only installs the service worker, which does the rest (see "./worker/index.jsx").
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/offline/sw.js", { scope: "/offline" }).catch(console.error);
  navigator.serviceWorker.ready.then(({ active }) => {
    showButton();
    // On the first visit or after a hard reload, the page came straight from the server,
    // so the service worker may not know the latest notes yet.
    if (!navigator.serviceWorker.controller) {
      active.postMessage("sync");
    }
  });

  // Update the page when the connection comes or goes: loading it also sends waiting changes.
  addEventListener("online", refresh);
  addEventListener("offline", refresh);
}

const [navigation] = performance.getEntriesByType("navigation");
if (navigation instanceof PerformanceNavigationTiming) {
  showTime(navigation.responseEnd - navigation.startTime);
}

/** The button to go offline is of no use without a service worker, so it is hidden at first. */
function showButton() {
  document.querySelector("#status button")?.removeAttribute("hidden");
}

/** Shows how long it took to load the page, from the click to the last byte. */
function showTime(duration) {
  document.querySelector("#status .on-time").textContent =
    `Loaded in ${Math.max(1, Math.round(duration))} ms`;
}

/** Replaces the status and the notes, but keeps the form with the text you are writing. */
async function refresh() {
  try {
    const start = performance.now();
    const response = await fetch(location.href);
    const page = new DOMParser().parseFromString(await response.text(), "text/html");
    for (const id of ["status", "notes"]) {
      document.getElementById(id).replaceWith(page.getElementById(id));
    }
    showTime(performance.now() - start);
    await navigator.serviceWorker.ready;
    showButton();
  } catch (error) {
    console.error(error);
  }
}
