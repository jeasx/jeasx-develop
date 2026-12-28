import { readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

const NODE_ENV_IS_DEVELOPMENT = process.env.NODE_ENV === "development";

/**
 * Writes a JSON file which maps browser entry points to their hashed outputs,
 * e.g. "/foo/index.js" → "/foo/index-7XK2QF.js". Works as esbuild and Bun plugin.
 * Scans the directory of the file for "index-<hash>.js|css" after each build,
 * so it relies on a clean output directory. A leading dot in the file name keeps it from being served.
 *
 * @param {string} file Path of the JSON file to write, e.g. "dist/.file-map.json".
 */
export function buildFileMap(file) {
  return {
    name: "jeasx-file-map",
    setup(build) {
      if (!NODE_ENV_IS_DEVELOPMENT) {
        build.onEnd(() => writeFileMap(file));
      }
    },
  };
}

/** @param {string} file */
async function writeFileMap(file) {
  const root = dirname(file);
  const files = {};
  const dirents = await readdir(root, { recursive: true, withFileTypes: true });
  for (const dirent of dirents) {
    if (!dirent.isFile()) {
      continue;
    }
    const url = "/" + relative(root, join(dirent.parentPath, dirent.name)).split(sep).join("/");
    // "/foo/index-7XK2QF.js" → "/foo/index.js"
    const match = url.match(/^(.*\/index)-[A-Za-z0-9]+(\.(?:js|css))$/);
    if (match) {
      files[match[1] + match[2]] = url;
    }
  }
  await writeFile(file, JSON.stringify(files));
}

/**
 * Compiles MDX to JS. Works as a plugin for both esbuild and Bun.
 */
export async function mdx() {
  const { compile } = await import("@mdx-js/mdx");
  const { default: rehypePrismPlus } = await import("rehype-prism-plus");

  /** @type {import("@mdx-js/mdx").CompileOptions} */
  const options = {
    development: NODE_ENV_IS_DEVELOPMENT,
    jsxImportSource: "jsx-async-runtime",
    elementAttributeNameCase: "html",
    stylePropertyNameCase: "css",
    rehypePlugins: [rehypePrismPlus],
  };

  return {
    name: "mdx",
    setup(build) {
      build.onLoad({ filter: /\.mdx$/ }, async ({ path }) => {
        const value = await readFile(path, "utf8");
        try {
          return { contents: String(await compile({ path, value }, options)), loader: "js" };
        } catch (error) {
          // Report the position in the MDX file. Columns are zero-based.
          const { reason = String(error), line = 1, column = 1 } = error;
          const lineText = value.split(/\r?\n/)[line - 1];
          return {
            errors: [
              { text: reason, location: { file: path, line, column: column - 1, lineText } },
            ],
          };
        }
      });
    },
  };
}
