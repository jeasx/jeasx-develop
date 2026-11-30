import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Key of the file map on globalThis. Every route bundles its own copy of this module,
 * so a module variable would read the file once per route.
 */
const FILE_MAP_KEY = Symbol.for("jeasx-expo.fileMap");

/**
 * Returns the hashed path of a browser entry point (see buildFileMap in jeasx.plugins.js),
 * so browsers load a changed file instead of a cached copy. Returns the path unchanged
 * if it has no hashed entry, e.g. in development, where outputs aren't hashed.
 *
 * @param {string} path
 */
export default function hashedPath(path) {
  /** @type {Record<string, string>} */
  let files = globalThis[FILE_MAP_KEY];
  if (!files) {
    try {
      files = JSON.parse(readFileSync(join(process.cwd(), process.env.FILE_MAP_PATH), "utf8"));
    } catch {
      files = {};
    }
    globalThis[FILE_MAP_KEY] = files;
  }
  return files[path] ?? path;
}
