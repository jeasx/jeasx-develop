import { readdir, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

/**
 * Writes a JSON file which maps browser entry points to their hashed outputs,
 * e.g. "/foo/index.js" → "/foo/index-7XK2QF.js". Works as esbuild and Bun plugin.
 * Scans the directory of the file for "index-<hash>.js|css" after each build,
 * so it relies on a clean output directory. A leading dot in the file name keeps it from being served.
 *
 * @param {string} file Path of the JSON file to write, e.g. "dist/.file-map.json".
 */
export function buildFileMap(file) {
  const root = dirname(file);
  return {
    name: "hashed-file-map",
    setup(build) {
      // Outputs aren't hashed in development.
      if (process.env.NODE_ENV === "development") {
        return;
      }
      build.onEnd(async () => {
        const files = {};
        const dirents = await readdir(root, { recursive: true, withFileTypes: true });
        for (const dirent of dirents) {
          if (!dirent.isFile()) {
            continue;
          }
          const url =
            "/" + relative(root, join(dirent.parentPath, dirent.name)).split(sep).join("/");
          // "/foo/index-7XK2QF.js" → "/foo/index.js"
          const match = url.match(/^(.*\/index)-[A-Za-z0-9]+(\.(?:js|css))$/);
          if (match) {
            files[match[1] + match[2]] = url;
          }
        }
        await writeFile(file, JSON.stringify(files));
      });
    },
  };
}
