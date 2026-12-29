import { html, jsxToStream } from "jsx-async-runtime";
import Notes from "../Notes";
import { MAX_CHANGES, PATH, reduce, toChange } from "../state";

/**
 * A service worker which answers requests for "/offline" like a Jeasx route:
 *
 * - POST: puts the submitted change into the outbox and redirects to the page.
 * - GET: sends the outbox to the server and passes on its page. If the server can't be reached,
 *   it renders the page itself, with the same component and reducer as the server.
 *
 * It is loaded by "/offline/sw.js" (see "../[sw.js].jsx"), which sets `self.offline`.
 */

/** @type {{ head: string, tail: string, assets: string[] }} */
const { head, tail, assets } = self["offline"];

/**
 * @typedef {object} State
 * @property {import("../state").Note[]} [notes] The notes as the server knows them. Missing until
 *   the first answer of the server.
 * @property {import("../state").Change[]} outbox Changes the server didn't confirm yet.
 * @property {boolean} [paused] The visitor switched the network off.
 */

const ASSET_CACHE = "offline-assets";
const STATE_CACHE = "offline-state";

/** On a bad connection, don't wait longer than this for the server, in ms. */
const TIMEOUT = 4000;

/** Set while pages are rendered here, so their files don't wait for the server again. */
let isOffline = false;

const worker = /** @type {any} */ (self);

worker.addEventListener("install", (event) => {
  event.waitUntil(install());
});

worker.addEventListener("activate", (event) => {
  event.waitUntil(activate());
});

// Sent by pages which were loaded without the service worker, see "../index.js".
worker.addEventListener("message", (event) => {
  event.waitUntil(sync().catch(() => {}));
});

worker.addEventListener("fetch", (event) => {
  const { origin, pathname } = new URL(event.request.url);
  if (origin !== location.origin) {
    return;
  }
  if (pathname.replace(/\/$/, "") === PATH) {
    event.respondWith(event.request.method === "POST" ? submit(event.request) : show(event));
  } else if (assets.includes(pathname)) {
    event.respondWith(loadAsset(event, pathname));
  }
});

/** Stores all files of the page, and replaces an older service worker right away. */
async function install() {
  const cache = await caches.open(ASSET_CACHE);
  await cache.addAll(assets);
  await worker.skipWaiting();
}

/** Removes files of older builds and loads the notes, so they are there when needed. */
async function activate() {
  const cache = await caches.open(ASSET_CACHE);
  for (const request of await cache.keys()) {
    if (!assets.includes(new URL(request.url).pathname)) {
      await cache.delete(request);
    }
  }
  await sync().catch(() => {});
}

/**
 * Answers a submitted form. This needs no server: the page which is loaded next sends the
 * change. It only has to wait for its turn if earlier changes are being sent right now.
 *
 * @param {Request} request
 */
async function submit(request) {
  const fields = Object.fromEntries(await request.formData());
  await update((state) => {
    if (fields["network"]) {
      return { ...state, paused: fields["network"] === "off" };
    }
    const change = toChange(fields);
    return change ? { ...state, outbox: [...state.outbox, change] } : state;
  });
  return Response.redirect(PATH, 303);
}

/** Answers with the page of the server, or renders it here if that fails. */
async function show(event) {
  try {
    // Goes first: the server has to know all changes before it renders the page,
    // and the copy here has to hold the same notes as the page.
    await sync();
    const response = await request(event.request);
    isOffline = false;
    return response;
  } catch {
    // Offline: go on below.
  }
  isOffline = true;
  return render(await load());
}

/**
 * Answers with a file of the page and keeps a copy for later. The copy is renewed every time,
 * as file names have no hash in development: otherwise you would get outdated styles offline.
 */
async function loadAsset(event, pathname) {
  const cache = await caches.open(ASSET_CACHE);
  if (!isOffline) {
    try {
      const response = await request(event.request);
      event.waitUntil(cache.put(pathname, response.clone()));
      return response;
    } catch {
      // Offline: go on below.
    }
  }
  return (await cache.match(pathname)) ?? fetch(event.request);
}

/** @param {State} state */
function render({ notes = [], outbox, paused }) {
  const page = (
    <>
      {html(head)}
      <Notes notes={outbox.reduce(reduce, notes)} outbox={outbox} paused={paused} worker />
      {html(tail)}
    </>
  );
  return new Response(jsxToStream(page).pipeThrough(new TextEncoderStream()), {
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

/**
 * Sends the outbox to the server and stores the notes it returns. If it fails halfway, all
 * changes are sent again later: applying them twice gives the same notes. Fails if offline.
 */
function sync() {
  return update(async (state) => {
    if (state.paused) {
      throw new Error("The visitor switched the network off");
    }
    let { notes, outbox } = state;
    do {
      const response = await request(`${PATH}/sync`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notes, changes: outbox.slice(0, MAX_CHANGES) }),
      });
      notes = await response.json();
      outbox = outbox.slice(MAX_CHANGES);
    } while (outbox.length > 0);
    return { ...state, notes, outbox };
  });
}

/**
 * Like fetch, but fails if the server doesn't answer in time or answers with an error.
 *
 * @param {RequestInfo} input
 * @param {RequestInit} [init]
 */
async function request(input, init) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT);
  try {
    const response = await fetch(input, { ...init, signal: controller.signal });
    if (!response.ok) {
      throw new Error(`The server answered with status ${response.status}`);
    }
    return response;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Browsers stop idle service workers at any time, so the state is stored as JSON in a cache.
 *
 * @returns {Promise<State>}
 */
async function load() {
  const response = await caches.match(`${PATH}/state`, { cacheName: STATE_CACHE });
  return response ? await response.json() : { outbox: [] };
}

/**
 * Changes the stored state. The lock makes sure that changes run one after another,
 * so none gets lost, e.g. if you add a note while an earlier one is sent.
 *
 * @param {(state: State) => State | Promise<State>} change
 */
function update(change) {
  return navigator.locks.request(STATE_CACHE, async () => {
    const state = await change(await load());
    const cache = await caches.open(STATE_CACHE);
    await cache.put(`${PATH}/state`, Response.json(state));
  });
}
