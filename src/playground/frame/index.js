// Runs inside the sandboxed iframe (see "../Sandbox.jsx"). It starts a Web Worker, which renders
// the code of the visitor, and writes the markup into this document as it arrives, like a browser
// does for a page from a server. The page around it gets a copy of every message.

/** The worker is asked every INTERVAL ms if it is still alive, and stopped after MAX_MISSED. */
const INTERVAL = 250;
const MAX_MISSED = 8;

/** Goes before the markup of the visitor. Links open nowhere, as the sandbox allows no popups. */
const HEAD = `<!DOCTYPE html>
<meta name="color-scheme" content="dark">
<base target="_blank">
<style>body { margin: 1.25rem; font: 1.0625rem/1.6 system-ui, sans-serif }</style>
`;

const config = JSON.parse(document.getElementById("config").textContent);

// The document has no origin, so it can't start a worker from a URL of this site, but a blob can.
const starter = new Blob([`importScripts(${JSON.stringify(config.worker)});`], {
  type: "text/javascript",
});
const worker = new Worker(URL.createObjectURL(starter));

let missed = 0;
let started = false;

// Code like "while (true) {}" blocks the worker, so it doesn't answer anymore. Without a worker,
// it would freeze the whole tab, which happens fast while somebody is typing a loop.
const timer = setInterval(() => {
  if (++missed > MAX_MISSED) {
    finish({ type: "error", message: "Stopped: the code was busy for too long. Endless loop?" });
  } else {
    worker.postMessage({ type: "ping" });
  }
}, INTERVAL);

worker.addEventListener("message", ({ data }) => {
  missed = 0;
  if (data.type === "chunk") {
    if (!started) {
      started = true;
      document.open();
      document.write(HEAD);
    }
    document.write(data.html);
    send(data);
  } else if (data.type === "done" || data.type === "error") {
    finish(data);
  } else if (data.type === "log") {
    send(data);
  }
});

worker.addEventListener("error", (event) => {
  finish({ type: "error", message: event.message || "The worker couldn't be started." });
});

worker.postMessage({ type: "run", code: config.code });

/** @param {object} message The last message of this run. */
function finish(message) {
  clearInterval(timer);
  worker.terminate();
  if (started) {
    document.close();
  }
  send(message);
}

/** The page checks which iframe a message comes from, and only shows it as text. */
function send(message) {
  parent.postMessage(message, "*");
}
