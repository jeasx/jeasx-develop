import { readFileSync } from "node:fs";
import { join } from "node:path";

// Each route bundles its own copy of this module, so the map is kept on globalThis
// to read the file only once for all routes.
/** @type {Record<string, string>} */
const files = (globalThis.hashedFileMap ??= readFileMap());

/**
 * Returns the hashed path of a browser entry point (see buildFileMap in jeasx.plugins.js),
 * so browsers load a changed file instead of a cached copy. Returns the path unchanged
 * if it has no hashed entry, e.g. in development, where outputs aren't hashed.
 *
 * @param {string} path
 */
export default function hashedPath(path) {
  return files[path] ?? path;
}

/** Reads the map written by the build. In development, there is none. */
function readFileMap() {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), process.env.FILE_MAP_PATH), "utf8"));
  } catch {
    return {};
  }
}
