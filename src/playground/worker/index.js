import run from "./run";

// A Web Worker which renders the code of the visitor. It is started by "../frame/index.js".

const start = performance.now();

// Show the messages in the playground, as many visitors don't have the console open.
for (const level of ["log", "info", "warn", "error"]) {
  const original = console[level];
  console[level] = (...values) => {
    original(...values);
    postMessage({ type: "log", text: values.map(toText).join(" ").slice(0, 2000), time: time() });
  };
}

// The policy in "../Sandbox.jsx" blocks all requests. Browsers only report "Failed to fetch" then,
// which looks like a mistake in the code, so say what is going on.
globalThis.fetch = async () => {
  throw new Error("fetch is blocked in the playground. Use a timer to simulate slow data.");
};

addEventListener("message", async ({ data }) => {
  if (data.type === "ping") {
    postMessage({ type: "pong" });
    return;
  }
  try {
    for await (const html of run(data.code)) {
      postMessage({ type: "chunk", html, time: time() });
    }
    postMessage({ type: "done", time: time() });
  } catch (error) {
    postMessage({ type: "error", message: String(error?.message || error) });
  }
});

/** Milliseconds since the start. */
function time() {
  return Math.round(performance.now() - start);
}

function toText(value) {
  if (typeof value === "string") {
    return value;
  }
  try {
    return value instanceof Error ? String(value) : (JSON.stringify(value) ?? String(value));
  } catch {
    return String(value);
  }
}
