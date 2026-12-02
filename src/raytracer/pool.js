import { availableParallelism } from "node:os";
import { Worker } from "node:worker_threads";

/**
 * A pool of worker threads shared by all requests. Tracing blocks a thread for a while; in the
 * pool, several cores trace in parallel and the main thread stays free to answer other requests.
 *
 * The threads run "[tile-worker].js", which Jeasx bundles next to this route in dist/raytracer,
 * so it is found relative to import.meta.url of the bundled route.
 */
const WORKER_URL = new URL("./[tile-worker].js", import.meta.url);

/**
 * Number of threads, and how many tiles one request may have in the pool at once. Capped,
 * because every thread is a V8 instance with its own heap, and in a container the core
 * count may be the host's rather than the container's CPU limit.
 */
export const THREADS = Math.min(availableParallelism(), 4);

/** Threads are stopped after this long without work, so an idle server gives back their memory. */
const IDLE_TIMEOUT = 60_000;

// Kept on globalThis: in development, Jeasx reloads changed routes as new modules. A pool
// started by an older version of this file is shut down instead of leaking its threads.
/**
 * @typedef {{ angle: number, samples: number }} View
 * @typedef {{ id: number, view: View, column: number, row: number,
 *   resolve: (png: string) => void, reject: (error: unknown) => void }} Task
 * @type {{ url: string, workers: Worker[], idle: Worker[], queue: Task[],
 *   pending: Map<number, Task>, timer?: NodeJS.Timeout }}
 */
let pool = globalThis.raytracerPool;
if (pool?.url !== import.meta.url) {
  clearTimeout(pool?.timer);
  (pool?.workers ?? pool?.idle)?.forEach((worker) => worker.terminate());
  pool = globalThis.raytracerPool = {
    url: import.meta.url,
    workers: [],
    idle: [],
    queue: [],
    pending: new Map(),
  };
}

let nextId = 0;

/** Starts the threads on first use, so the server boots without them. */
function start() {
  clearTimeout(pool.timer);
  if (pool.workers.length) {
    return;
  }
  for (let i = 0; i < THREADS; i++) {
    const worker = new Worker(WORKER_URL);
    // Idle threads must not keep the process alive on shutdown.
    worker.unref();
    worker.on("message", ({ id, png }) => {
      pool.pending.get(id)?.resolve(png);
      pool.pending.delete(id);
      pool.idle.push(worker);
      dispatch();
      scheduleStop();
    });
    // A crashed thread fails the tiles in progress; the next request starts a fresh pool.
    worker.on("error", (error) => {
      for (const task of [...pool.pending.values(), ...pool.queue]) {
        task.reject(error);
      }
      stop();
    });
    pool.workers.push(worker);
    pool.idle.push(worker);
  }
}

/** Stops all threads once every one of them is idle for IDLE_TIMEOUT. */
function scheduleStop() {
  if (pool.queue.length || pool.idle.length < pool.workers.length) {
    return;
  }
  clearTimeout(pool.timer);
  pool.timer = setTimeout(stop, IDLE_TIMEOUT);
  pool.timer.unref();
}

function stop() {
  clearTimeout(pool.timer);
  pool.workers.forEach((worker) => worker.terminate());
  pool.workers = [];
  pool.idle = [];
  pool.queue = [];
  pool.pending.clear();
}

/** Hands queued tiles to idle threads, first come, first served. */
function dispatch() {
  while (pool.idle.length && pool.queue.length) {
    const worker = /** @type {Worker} */ (pool.idle.pop());
    const task = /** @type {Task} */ (pool.queue.shift());
    pool.pending.set(task.id, task);
    worker.postMessage({ id: task.id, view: task.view, column: task.column, row: task.row });
  }
}

/**
 * Traces one tile in the pool and resolves to the tile as base64 PNG.
 * @param {View} view
 * @param {number} column
 * @param {number} row
 * @returns {Promise<string>}
 */
export function traceTile(view, column, row) {
  start();
  return new Promise((resolve, reject) => {
    pool.queue.push({ id: nextId++, view, column, row, resolve, reject });
    dispatch();
  });
}
