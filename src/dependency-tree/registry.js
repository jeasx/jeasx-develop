import createLoader from "./createLoader";

/**
 * @typedef {{
 *   name: string,
 *   version: string,
 *   description?: string,
 *   dependencies?: Record<string, string>,
 * }} Manifest
 *
 * @typedef {ReturnType<typeof createRegistry>} Registry
 */

/** Milliseconds to wait for the registry, so a slow answer doesn't hold up the whole tree. */
const TIMEOUT = 5000;

/**
 * Loads the latest manifest of a package and keeps only the fields shown in the tree.
 *
 * @param {string} name
 * @param {AbortSignal} [signal]
 * @returns {Promise<Manifest>}
 */
export async function fetchManifest(name, signal) {
  const timeout = AbortSignal.timeout(TIMEOUT);
  const response = await fetch(`https://registry.npmjs.org/${name.replace("/", "%2F")}/latest`, {
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
  });
  if (!response.ok) {
    throw new Error(`${response.status} ${response.statusText}`);
  }
  const { name: fullName, version, description, dependencies } = await response.json();
  return { name: fullName, version, description, dependencies };
}

/**
 * A loader for the npm registry: the nodes are the latest manifests of the
 * packages, their children are the dependencies.
 *
 * @param {AbortSignal} [signal] Aborts all requests, e.g. when the tree is replaced.
 * @param {typeof fetchManifest} [load] The server passes one with a cache (see "./cachedManifest.js").
 */
export function createRegistry(signal, load = fetchManifest) {
  return createLoader({
    load,
    children: (manifest) => Object.keys(manifest.dependencies ?? {}).sort(),
    signal,
  });
}
