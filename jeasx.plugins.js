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

/**
 * Compiles Svelte components and modules with runes (".svelte.js"). Works as a plugin for both
 * esbuild and Bun. The styles of a component are imported as a virtual CSS file, so the bundler
 * writes them to the CSS file next to the entry point.
 *
 * @param {{ generate: "server" | "client" }} options
 */
export async function svelte({ generate }) {
  const { compile, compileModule } = await import("svelte/compiler");

  return {
    name: "svelte",
    setup(build) {
      /** Maps virtual CSS files to their content, e.g. "/project/src/Card.svelte.css". */
      const styles = new Map();

      build.onLoad({ filter: /\.svelte(\.js)?$/ }, async ({ path }) => {
        const source = await readFile(path, "utf8");
        const lines = source.split(/\r?\n/);

        // Errors and warnings share the same format. Lines are one-based, columns zero-based.
        const toMessage = ({ message, start, end }) => ({
          text: message,
          location: start && {
            file: path,
            line: start.line,
            column: start.column,
            length: end?.line === start.line ? end.column - start.column : 0,
            lineText: lines[start.line - 1],
          },
        });

        try {
          const { js, css, warnings } = path.endsWith(".js")
            ? compileModule(source, { filename: path, generate })
            : compile(source, { filename: path, generate, css: "external" });

          let contents = js.code;
          if (css) {
            const cssPath = `${path}.css`;
            styles.set(cssPath, `${css.code}\n/*# sourceMappingURL=${css.map.toUrl()} */`);
            contents += `\nimport ${JSON.stringify(cssPath)};`;
          }
          contents += `\n//# sourceMappingURL=${js.map.toUrl()}`;
          return { contents, loader: "js", warnings: warnings.map(toMessage) };
        } catch (error) {
          return { errors: [toMessage(error)] };
        }
      });

      build.onResolve({ filter: /\.svelte\.css$/ }, ({ path }) =>
        styles.has(path) ? { path, namespace: "svelte-css" } : undefined,
      );

      build.onLoad({ filter: /\.svelte\.css$/, namespace: "svelte-css" }, ({ path }) => ({
        contents: styles.get(path),
        loader: "css",
        // Resolves relative URLs in the styles from the directory of the component.
        resolveDir: dirname(path),
      }));
    },
  };
}
