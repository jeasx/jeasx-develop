import { bundleAsync } from "lightningcss";
import { existsSync, watch } from "node:fs";
import { glob, readFile, rm } from "node:fs/promises";
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  join,
  normalize,
  relative,
  resolve,
  sep,
} from "node:path";
import { pathToFileURL } from "node:url";
import { styleText } from "node:util";
import { rolldown, VERSION } from "rolldown";
import env from "./env.js";

env();

const CWD = process.cwd();
const CONFIG = (await import(pathToFileURL(join(CWD, "jeasx.config.js")).href)).default;
const NODE_ENV_IS_DEVELOPMENT = process.env.NODE_ENV === "development";

// Max output files listed in the build summary.
const MAX_LISTED_OUTPUTS = process.stdout.rows ? Math.floor(process.stdout.rows / 2) : Infinity;

// Merged with "output" of jeasx.config.js, which only overrides single options.
/** @type {import("rolldown").OutputOptions} */
const OUTPUT_OPTIONS = {
  dir: "dist",
  format: "esm",
  minify: !NODE_ENV_IS_DEVELOPMENT,
  // Like esbuild without "splitting", every entry point is bundled on its own (see entryBuilds).
  codeSplitting: false,
  // Hashes without "-" or "_", like esbuild.
  hashCharacters: "base36",
  // Keep brackets of server routes, e.g. "[index].js".
  sanitizeFileName: false,
};

/**
 * Like esbuild's packages: "external", imports of packages (e.g. "react", "node:fs") stay external.
 * They are resolved first, so aliases like tsconfig "paths" (e.g. "@app/utils") are still bundled.
 * @type {import("rolldown").Plugin}
 */
const EXTERNAL_PACKAGES_PLUGIN = {
  name: "jeasx-external-packages",
  resolveId: {
    filter: { id: /^[\w@]/ },
    async handler(source, importer, options) {
      // Entry points and absolute paths on Windows, e.g. "C:\\src", aren't packages.
      if (!importer || isAbsolute(source)) {
        return;
      }
      const resolved = await this.resolve(source, importer, options);
      if (!resolved || resolved.external || /[\\/]node_modules[\\/]/.test(resolved.id)) {
        return { id: source, external: true };
      }
      return resolved;
    },
  },
};

// Unlike esbuild, "**" doesn't match folders starting with a dot, e.g. "src/.well-known", so they
// need a pattern of their own.
/** @returns {Promise<import("rolldown").BuildOptions>} */
async function serverOptions() {
  const config = await CONFIG.ROLLDOWN_SERVER_OPTIONS?.();
  return {
    input: ["src/**/[[]*[]].*", "src/**/.*/**/[[]*[]].*"],
    platform: "node",
    ...config,
    plugins: [EXTERNAL_PACKAGES_PLUGIN, ...(config?.plugins ?? [])],
  };
}

/** @returns {Promise<import("rolldown").BuildOptions>} */
async function browserOptions() {
  return {
    input: ["src/**/index.*", "src/**/.*/**/index.*"],
    platform: "browser",
    ...(await CONFIG.ROLLDOWN_BROWSER_OPTIONS?.()),
  };
}

/** Files each entry point depends on, so only affected entry points are rebuilt while watching. */
const DEPENDENCIES = new Map();

/** Files read by any build, also by failed ones, so those outside of "src" are watched, too. */
const WATCH_FILES = new Set();

/** Output files of each entry point, so those not written anymore are deleted while watching. */
const OUTPUTS = new Map();

/**
 * Handles what Rolldown doesn't: CSS and files with module type "asset". CSS is processed in two
 * phases, as the URLs of emitted files are only known while generating:
 *
 * 1. load: Files with module type "asset" are emitted and export their absolute URL
 *    (e.g. "/logo-1x2y3z.svg"), like esbuild's "file" loader with publicPath "/".
 * 2. transform: CSS files are bundled with Lightning CSS (see bundleCss), with placeholders for the
 *    URLs of emitted files. They become JS modules, which export the class names of CSS modules.
 * 3. augmentChunkHash and generateBundle: The CSS of the modules of a chunk, with the final URLs,
 *    is written next to it. CSS entry points don't leave an empty JS chunk behind.
 * @param {Record<string, import("rolldown").ModuleType>} moduleTypes
 * @returns {import("rolldown").Plugin}
 */
function cssAndAssetsPlugin(moduleTypes) {
  /** @type {Map<string, BundledCss>} */
  const cssByModule = new Map();
  // Returns the CSS of the modules of a chunk, with the final URLs of emitted files. The external
  // "@import" rules of all modules go first, as they must precede all other rules.
  const chunkCss = (context, chunk) => {
    const modules = chunk.moduleIds.flatMap((id) => cssByModule.get(id) ?? []);
    const externalImports = modules.flatMap((module) => module.externalImports);
    const rules = modules.map(({ css, assetUrls }) => {
      for (const [placeholder, { ref, suffix }] of assetUrls) {
        css = css.replaceAll(placeholder, `/${context.getFileName(ref)}${suffix}`);
      }
      return css;
    });
    return [...externalImports, ...rules].join("");
  };
  return {
    name: "jeasx-css-and-assets",
    async load(id) {
      if (moduleTypes[extname(id)] === "asset") {
        const ref = await emitAsset(this, id);
        return { code: `export default import.meta.ROLLUP_FILE_URL_${ref};`, moduleType: "js" };
      }
    },
    resolveFileUrl: ({ fileName }) => JSON.stringify(`/${fileName}`),
    // Matches files and virtual modules, e.g. "Card.vue?vue&type=style&index=0&lang.css".
    transform: {
      filter: { id: /\.css$/ },
      async handler(code, id) {
        const bundled = await bundleCss(this, code, id);
        cssByModule.set(id, bundled);
        // The module must not be tree-shaken, so it stays in the "moduleIds" of its chunk.
        return {
          code: cssModuleExports(bundled.exports),
          moduleType: "js",
          moduleSideEffects: "no-treeshake",
        };
      },
    },
    // Changed CSS must change the hash of the chunk, as the CSS file takes its name.
    augmentChunkHash(chunk) {
      return chunkCss(this, chunk);
    },
    generateBundle(_, bundle) {
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === "chunk") {
          const source = chunkCss(this, chunk);
          const fileName = chunk.fileName.replace(/\.[^.]+$/, ".css");
          if (source) this.emitFile({ type: "asset", fileName, source });
          if (chunk.facadeModuleId?.endsWith(".css")) delete bundle[chunk.fileName];
        }
      }
    },
  };
}

/**
 * @typedef {object} BundledCss
 * @property {string} css With placeholders for the URLs of emitted files, e.g. url("aB3dE6").
 * @property {Map<string, { ref: string, suffix: string }>} assetUrls Placeholder → reference
 *   of the emitted file and the rest of its URL, e.g. "?v=2#iefix".
 * @property {string[]} externalImports Rules like '@import "https://…";' for external URLs.
 * @property {import("lightningcss").CSSModuleExports | void} exports Class names of CSS modules.
 */

// Absolute paths and URLs in CSS stay as they are, e.g. "/a.svg", "https://…", "data:…", "#id".
const EXTERNAL_URL = /^([a-z][\w+.-]*:|\/|#)/i;

/**
 * Bundles a CSS module and the files it imports by "@import". Local files referenced by url() are
 * emitted, "@import" rules of external URLs are kept.
 * @param {import("rolldown").PluginContext} context
 * @param {string} code
 * @param {string} id
 * @returns {Promise<BundledCss>}
 */
async function bundleCss(context, code, id) {
  const result = await bundleAsync({
    filename: id,
    minify: !NODE_ENV_IS_DEVELOPMENT,
    // Also matches Vue's <style module>, e.g. "Card.vue?vue&type=style&index=0&lang.module.css".
    cssModules: id.endsWith(".module.css"),
    // Replaces every url() with a placeholder, listed in "dependencies".
    analyzeDependencies: true,
    resolver: {
      read: (file) => {
        // The module itself may be virtual or transformed by other plugins, so use its code.
        if (file === id) {
          return code;
        }
        // Not a module, so Rolldown doesn't know that the build depends on it.
        context.addWatchFile(file);
        return readFile(file, "utf8");
      },
      // Rolldown also resolves packages, e.g. @import "prismjs/themes/prism.css".
      resolve: async (specifier, from) =>
        EXTERNAL_URL.test(specifier)
          ? { external: specifier }
          : ((await context.resolve(specifier, from))?.id ?? join(dirname(from), specifier)),
    },
  });
  let css = result.code.toString();
  const assetUrls = new Map();
  const externalImports = [];
  for (const { type, url, placeholder, loc, supports, media } of result.dependencies) {
    if (type === "import") {
      // Removed from the CSS by Lightning CSS, so written again. Its layer() isn't reported.
      const conditions = [supports && `supports(${supports})`, media].filter(Boolean);
      externalImports.push(`@import ${[JSON.stringify(url), ...conditions].join(" ")};\n`);
    } else if (EXTERNAL_URL.test(url)) {
      // Placeholders are written in double quotes, e.g. url("aB3dE6").
      css = css.replaceAll(placeholder, url.replaceAll('"', '\\"'));
    } else {
      // Relative to the CSS file containing the url(), which may be imported by "@import".
      const [, path, suffix] = url.match(/^([^?#]*)(.*)$/);
      const file = join(dirname(loc.filePath), path);
      context.addWatchFile(file);
      assetUrls.set(placeholder, { ref: await emitAsset(context, file), suffix });
    }
  }
  return { css, assetUrls, externalImports, exports: result.exports };
}

/**
 * Returns the JS module of a CSS file. CSS modules export their class names, with composed ones,
 * e.g. { big: "a_big a_title" }, like esbuild's "local-css" loader.
 * @param {import("lightningcss").CSSModuleExports | void} exports
 */
function cssModuleExports(exports) {
  if (!exports) {
    return "export {}";
  }
  // Sorted, as Lightning CSS returns them in random order, which would change the hash.
  const classes = {};
  for (const key of Object.keys(exports).sort()) {
    const { name, composes } = exports[key];
    classes[key] = [name, ...composes.map((composed) => composed.name)].join(" ");
  }
  return `export default ${JSON.stringify(classes)};`;
}

/**
 * Emits the file and returns its reference, which "getFileName" turns into its output path.
 * @param {import("rolldown").PluginContext} context
 * @param {string} file
 */
async function emitAsset(context, file) {
  return context.emitFile({
    type: "asset",
    name: basename(file),
    originalFileName: file,
    source: await readFile(file),
  });
}

/** @typedef {{ entry: string, options: import("rolldown").BuildOptions }} EntryBuild */

/**
 * Returns one build per entry point.
 * Without code splitting, Rolldown accepts only one entry point per build. A multi-entry build
 * would share modules between entry points in chunks, unlike esbuild without "splitting".
 * @param {() => Promise<import("rolldown").BuildOptions>} getOptions
 * @returns {Promise<EntryBuild[]>}
 */
async function entryBuilds(getOptions) {
  const { input, plugins = [], output, ...options } = await getOptions();
  // Like esbuild, only treat paths with "*" as globs, so "src/[index].jsx" is a file, and missing
  // files are reported.
  const paths = [input].flat();
  const files = paths.filter((path) => !path.includes("*")).map(normalize);
  const globs = paths.filter((path) => path.includes("*"));
  const entries = [...new Set([...files, ...(await Array.fromAsync(glob(globs)))])];
  if (entries.length === 0) {
    return [];
  }
  // Like esbuild, output paths are relative to the lowest common ancestor of the entry points.
  const root = lowestCommonAncestor(entries.map(dirname));
  // Like esbuild, files outside the root get "_.._" instead of "..", e.g. "_.._/fonts/font-[hash].woff2".
  // Separated by "/" also on Windows, as the paths of assets become URLs.
  const outputPath = (file) =>
    relative(root, file)
      .split(sep)
      .map((part) => (part === ".." ? "_.._" : part))
      .join("/");
  return entries.map((entry) => ({
    entry,
    options: {
      // Supports e.g. import text from "./file.txt" with { type: "text" }, like esbuild.
      experimental: { importAttributes: true },
      ...options,
      input: { [outputPath(entry).replace(/\.[^./]+$/, "")]: entry },
      // Last, so CSS is bundled after other plugins transformed it (e.g. Vue's scoped CSS).
      plugins: [...plugins, cssAndAssetsPlugin(options.moduleTypes ?? {})],
      output: {
        // Like esbuild's assetNames "[dir]/[name]-[hash]". Assets without a file go to the root.
        assetFileNames: ({ originalFileNames: [file] }) =>
          outputPath(join(file ? dirname(file) : root, "[name]-[hash][extname]")),
        ...OUTPUT_OPTIONS,
        ...output,
      },
    },
  }));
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

/** Returns the builds of the server and of the browser, in this order. */
function readTargets() {
  return Promise.all([serverOptions, browserOptions].map(entryBuilds));
}

/**
 * Builds an entry point. In development, the files it depends on are recorded: its modules, and the
 * files added by plugins with "addWatchFile", e.g. CSS files imported by "@import".
 * @param {EntryBuild} build
 */
async function buildEntry({ entry, options: { output, ...options } }) {
  // Unknown after an error, so the entry point is rebuilt on every change until it's fixed.
  DEPENDENCIES.delete(entry);
  const build = await rolldown(options);
  try {
    const result = await build.write(output);
    if (NODE_ENV_IS_DEVELOPMENT) {
      // Normalized like the changed files reported by "fs.watch", e.g. "\\" as separator on Windows.
      DEPENDENCIES.set(entry, new Set((await build.watchFiles).map(normalize)));
    }
    return result;
  } finally {
    if (NODE_ENV_IS_DEVELOPMENT) {
      // Also available after an error, e.g. to notice when a broken file outside of "src" is fixed.
      (await build.watchFiles).forEach((file) => WATCH_FILES.add(normalize(file)));
    }
    await build.close();
  }
}

/**
 * Runs the builds concurrently and logs the result. A failed production build exits the process.
 * @param {EntryBuild[]} builds
 */
async function bundle(builds) {
  if (builds.length === 0) {
    return;
  }
  const start = performance.now();
  const results = await Promise.allSettled(builds.map(buildEntry));
  if (NODE_ENV_IS_DEVELOPMENT) {
    const outputs = new Map();
    results.forEach((result, i) => {
      if (result.status === "fulfilled") {
        const { entry, options } = builds[i];
        const files = result.value.output.map((file) => join(options.output.dir, file.fileName));
        outputs.set(entry, new Set(files));
      }
    });
    await updateOutputs(outputs);
  }
  const errors = results.filter((result) => result.status === "rejected");
  errors.forEach((error) => console.error(error.reason.message ?? error.reason));
  const failed = errors.length > 0;
  if (!failed && !NODE_ENV_IS_DEVELOPMENT) {
    listOutputs(results);
  }
  const duration = Math.round(performance.now() - start);
  console.info(
    failed
      ? styleText("red", `✘ Failed in ${duration}ms`)
      : styleText("green", `⚡ Done in ${duration}ms`),
  );
  if (failed && !NODE_ENV_IS_DEVELOPMENT) {
    process.exit(1);
  }
}

/**
 * Records the output files of entry points, and deletes those they wrote before, but not anymore,
 * e.g. after a route was renamed. Files which another entry point writes, e.g. shared assets, are
 * kept. All entry points are recorded first, as a file may move from one to another.
 * @param {Map<string, Set<string>>} outputs Output files by entry point, none if it was removed.
 */
async function updateOutputs(outputs) {
  const stale = [];
  for (const [entry, files] of outputs) {
    stale.push(...[...(OUTPUTS.get(entry) ?? [])].filter((file) => !files.has(file)));
    OUTPUTS.set(entry, files);
  }
  if (stale.length > 0) {
    const current = new Set([...OUTPUTS.values()].flatMap((outputs) => [...outputs]));
    await Promise.all(
      stale.filter((file) => !current.has(file)).map((file) => rm(file, { force: true })),
    );
  }
}

/**
 * Lists the largest outputs, like esbuild and Bun. Assets emitted by several builds count once.
 * @param {PromiseSettledResult<import("rolldown").RolldownOutput>[]} results
 */
function listOutputs(results) {
  const sizes = new Map(
    results.flatMap(({ value }) =>
      value.output.map((file) => [
        join(OUTPUT_OPTIONS.dir, file.fileName),
        Buffer.byteLength(file.type === "chunk" ? file.code : file.source),
      ]),
    ),
  );
  const outputs = [...sizes].sort((a, b) => b[1] - a[1]);
  console.info();
  for (const [file, size] of outputs.slice(0, MAX_LISTED_OUTPUTS)) {
    console.info(
      `  ${file.padEnd(48)} ${styleText("cyan", `${(size / 1024).toFixed(1).padStart(10)}kb`)}`,
    );
  }
  if (outputs.length > MAX_LISTED_OUTPUTS) {
    console.info(`  ... and ${outputs.length - MAX_LISTED_OUTPUTS} more output files`);
  }
  console.info();
}

/**
 * Rebuilds only the entry points depending on changed files, and those with unknown dependencies:
 * new ones and those which failed. Files were added or deleted on "rename", so the entry points
 * are read again then. A single save often fires several events, so they are debounced, and
 * rebuilds never run concurrently. Besides "src", the folders of files outside of it are watched,
 * e.g. of shared modules or "tsconfig.json".
 * @param {EntryBuild[][]} targets
 */
function watchAndRebuild(targets) {
  let changed = new Set();
  let renamed = false;
  let timer;
  let queue = Promise.resolve();
  const rebuild = async () => {
    const files = [...changed];
    changed = new Set();
    if (renamed) {
      renamed = false;
      targets = await readTargets();
      // Entry points which were removed, e.g. by renaming a route, leave no output files behind.
      const entries = new Set(targets.flat().map(({ entry }) => entry));
      const removed = [...OUTPUTS.keys()].filter((entry) => !entries.has(entry));
      await updateOutputs(new Map(removed.map((entry) => [entry, new Set()])));
    }
    const affected = ({ entry }) => {
      const dependencies = DEPENDENCIES.get(entry);
      return !dependencies || files.some((file) => dependencies.has(file));
    };
    for (const builds of targets) {
      await bundle(builds.filter(affected));
    }
    watchOutsideFolders();
  };
  const onChange = (event, file) => {
    changed.add(file);
    renamed ||= event === "rename";
    clearTimeout(timer);
    timer = setTimeout(() => (queue = queue.then(rebuild).catch(console.error)), 50);
  };
  const src = join(CWD, "src");
  const folders = new Set();
  // Folders are watched instead of files, as many editors replace files when saving them.
  const watchOutsideFolders = () => {
    for (const file of WATCH_FILES) {
      const folder = dirname(file);
      if (
        folders.has(folder) ||
        `${folder}${sep}`.startsWith(`${src}${sep}`) ||
        folder.split(sep).includes("node_modules") ||
        !existsSync(folder)
      ) {
        continue;
      }
      folders.add(folder);
      const watcher = watch(folder, (event, filename) => {
        const changedFile = join(folder, filename ?? "");
        // Ignore unrelated files in the project folder, e.g. "dist" or files written by the app.
        if (folder !== CWD || WATCH_FILES.has(changedFile)) {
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
  watch(src, { recursive: true }, (event, filename) => onChange(event, join(src, filename ?? "")));
  watchOutsideFolders();
}

console.info(styleText("cyan", `Bundling with Rolldown v${VERSION}`));

// Like esbuild and Bun, the server builds run first, then the browser builds.
const targets = await readTargets();
for (const builds of targets) {
  await bundle(builds);
}
if (NODE_ENV_IS_DEVELOPMENT) {
  watchAndRebuild(targets);
}
