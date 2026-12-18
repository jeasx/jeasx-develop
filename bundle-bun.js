import { existsSync, watch } from "node:fs";
import { rm } from "node:fs/promises";
import { dirname, join, normalize, relative, resolve, sep } from "node:path";
import { pathToFileURL } from "node:url";
import { styleText } from "node:util";
import env from "./env.js";

env();

const CWD = process.cwd();
const CONFIG = (await import(pathToFileURL(join(CWD, "jeasx.config.js")).href)).default;
const NODE_ENV_IS_DEVELOPMENT = process.env.NODE_ENV === "development";

// Max output files listed in the build summary.
const MAX_LISTED_OUTPUTS = process.stdout.rows ? Math.floor(process.stdout.rows / 2) : Infinity;

/** @type {import("bun").BuildConfig} */
const COMMON_OPTIONS = {
  outdir: "dist",
  publicPath: "/",
  naming: { asset: "[dir]/[name]-[hash].[ext]" },
  format: "esm",
  throw: false,
  minify: !NODE_ENV_IS_DEVELOPMENT,
};

const SERVER_CONFIG = await CONFIG.BUN_SERVER_OPTIONS?.();
const BROWSER_CONFIG = await CONFIG.BUN_BROWSER_OPTIONS?.();

// Bun.build always replaces "process.env.NODE_ENV" with "production", also in development. Like
// esbuild, keep it on the server, so it's read at runtime, and replace it with the actual mode in
// the browser. "development" would also switch to the development JSX runtime, unlike esbuild.

/** @type {import("bun").BuildConfig} */
const SERVER_OPTIONS = {
  ...COMMON_OPTIONS,
  entrypoints: ["src/**/[[]*[]].*"],
  target: "node",
  packages: "external",
  ...SERVER_CONFIG,
  define: { "process.env.NODE_ENV": "process.env.NODE_ENV", ...SERVER_CONFIG?.define },
  jsx: { development: false, ...SERVER_CONFIG?.jsx },
};

/** @type {import("bun").BuildConfig} */
const BROWSER_OPTIONS = {
  ...COMMON_OPTIONS,
  entrypoints: ["src/**/index.*"],
  target: "browser",
  packages: "bundle",
  ...BROWSER_CONFIG,
  define: {
    "process.env.NODE_ENV": JSON.stringify(NODE_ENV_IS_DEVELOPMENT ? "development" : "production"),
    ...BROWSER_CONFIG?.define,
  },
  jsx: { development: false, ...BROWSER_CONFIG?.jsx },
};

/** Input files of each target's last successful build, so only affected targets are rebuilt. */
const INPUTS = new Map();

/** Output files of each target, so those not written anymore are deleted while watching. */
const OUTPUTS = new Map();

/**
 * Builds the server and the browser target, except for targets which read none of the changed files.
 * Targets whose inputs are unknown, e.g. at first or after a failed build, are always built.
 * @param {Set<string>} [changed]
 */
async function build(changed = new Set()) {
  for (const options of [SERVER_OPTIONS, BROWSER_OPTIONS]) {
    if (INPUTS.get(options)?.isDisjointFrom(changed)) {
      continue;
    }
    const start = performance.now();
    // Bun.build doesn't expand all globs, so expand them on every build to pick up new files while
    // watching. Like esbuild, also match folders starting with a dot, e.g. "src/.well-known", and only
    // treat paths with "*" as globs, so "src/[index].jsx" is a file, and missing files are reported.
    const entrypoints = options.entrypoints.flatMap((path) =>
      path.includes("*") ? [...new Bun.Glob(path).scanSync({ dot: true })] : path,
    );
    // Unlike esbuild, Bun.build fails without entry points (e.g. a project without "src/**/index.*").
    // Skip instead; while watching, entry points added later are picked up by the next build.
    if (entrypoints.length === 0) {
      continue;
    }
    // Like esbuild without "outbase", use the lowest common ancestor of the entry points as root,
    // so both bundlers write the same paths to "dist". Bun's own default differs and may nest
    // the output in "dist/src". A root set in jeasx.config.js takes precedence.
    // Bun.build rejects despite "throw: false" if a plugin fails in "onEnd". Handle it like any other
    // build error, so the server still starts in development.
    const { success, logs, outputs, metafile } = await Bun.build({
      root: lowestCommonAncestor(entrypoints.map(dirname)),
      ...options,
      entrypoints,
      // Lists the input files, also CSS files imported by "@import" and files referenced by url().
      metafile: NODE_ENV_IS_DEVELOPMENT,
    }).catch((error) => ({ success: false, logs: [error], outputs: [] }));
    logs.forEach((log) => console.warn(log));

    if (!success) {
      INPUTS.delete(options);
    } else if (NODE_ENV_IS_DEVELOPMENT) {
      // Normalized like the changed files, e.g. "\\" as separator on Windows.
      INPUTS.set(options, new Set(Object.keys(metafile.inputs).map(normalize)));
      // Delete files written before, but not anymore, e.g. after a route was renamed. Files which
      // the other target writes, e.g. shared assets, are kept.
      const files = new Set(outputs.map((output) => output.path));
      const stale = OUTPUTS.get(options)?.difference(files) ?? [];
      OUTPUTS.set(options, files);
      for (const file of stale) {
        if (!OUTPUTS.values().some((files) => files.has(file))) {
          await rm(file, { force: true });
        }
      }
    } else {
      outputs.sort((a, b) => b.size - a.size);
      console.info();
      for (const { path, size } of outputs.slice(0, MAX_LISTED_OUTPUTS)) {
        console.info(
          `  ${relative(CWD, path).padEnd(48)} ${styleText("cyan", `${(size / 1024).toFixed(1).padStart(10)}kb`)}`,
        );
      }
      if (outputs.length > MAX_LISTED_OUTPUTS) {
        console.info(`  ... and ${outputs.length - MAX_LISTED_OUTPUTS} more output files`);
      }
      console.info();
    }
    const duration = Math.round(performance.now() - start);
    console.info(
      success
        ? styleText("green", `⚡ Done in ${duration}ms`)
        : styleText("red", `✘ Failed in ${duration}ms`),
    );
    // Fail the production build only after the summary, so the failure is reported.
    if (!success && !NODE_ENV_IS_DEVELOPMENT) {
      process.exit(1);
    }
  }
}

/**
 * Returns the absolute path of the lowest common ancestor of the directories,
 * e.g. "/project/src" for ["src/a", "src/b/c"].
 * @param {string[]} dirs
 */
function lowestCommonAncestor(dirs) {
  // Resolved, as the "dirname" of a relative path never gets above ".", e.g. for "../shared".
  return dirs
    .map((dir) => resolve(dir))
    .reduce((ancestor, dir) => {
      while (relative(ancestor, dir).startsWith("..")) ancestor = dirname(ancestor);
      return ancestor;
    });
}

console.info(styleText("cyan", `Bundling with Bun v${Bun.version}`));

await build();

if (NODE_ENV_IS_DEVELOPMENT) {
  // Bun.build has no watch mode, so rebuild on changes. Build errors are logged, so don't stop on them.
  // A single save often fires several events, so debounce them, and never rebuild concurrently.
  // Files were added or deleted on "rename", e.g. new entry points, so all targets are built then.
  // Besides "src", the folders of input files outside of it are watched, e.g. of shared modules.
  let changed = new Set();
  let renamed = false;
  let timer;
  let queue = Promise.resolve();
  const rebuild = async () => {
    const files = changed;
    changed = new Set();
    if (renamed) {
      renamed = false;
      INPUTS.clear();
    }
    await build(files);
    watchOutsideFolders();
  };
  const onChange = (event, file) => {
    console.info(`Changed: ${file}`);
    changed.add(file);
    renamed ||= event === "rename";
    clearTimeout(timer);
    timer = setTimeout(() => (queue = queue.then(rebuild).catch(console.error)), 50);
  };
  // Also includes the inputs of earlier builds, as they are unknown after a failed build,
  // e.g. to notice when a broken file outside of "src" is fixed.
  const watchFiles = new Set();
  const folders = new Set();
  // Folders are watched instead of files, as many editors replace files when saving them.
  const watchOutsideFolders = () => {
    for (const file of [...INPUTS.values()].flatMap((inputs) => [...inputs])) {
      watchFiles.add(file);
      const folder = dirname(file);
      if (
        folders.has(folder) ||
        file.startsWith(`src${sep}`) ||
        file.split(sep).includes("node_modules") ||
        !existsSync(folder)
      ) {
        continue;
      }
      folders.add(folder);
      const watcher = watch(folder, (event, filename) => {
        const changedFile = join(folder, filename ?? "");
        // Ignore unrelated files, e.g. "dist" in the project folder.
        if (watchFiles.has(changedFile)) {
          onChange(event, changedFile);
        }
      });
      // E.g. the folder was deleted. It's watched again after the next build which reads its files.
      watcher.on("error", () => {
        watcher.close();
        folders.delete(folder);
      });
    }
  };
  watch("src", { recursive: true }, (event, filename) =>
    onChange(event, join("src", filename ?? "")),
  );
  watchOutsideFolders();
}
