import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Content hashes of local images by src. Stored on globalThis, because every route
 * bundles its own copy of this module.
 *
 * @type {Map<string, string | undefined>}
 */
const revisions = (globalThis.imageRevisions ??= new Map());

export default function Image({
  src,
  width = undefined,
  height = undefined,
  position = undefined,
  immutable = false,
  ...rest
}) {
  return (
    <img
      width={width}
      height={height}
      src={imagePath({ src, width, height, position, immutable })}
      {...rest}
    />
  );
}

export function imagePath({ src, width, height, position = "", immutable = false }) {
  const params = new URLSearchParams({
    src,
    width: width || "",
    height: height || "",
    position: position || "",
  });
  const hash = immutable ? undefined : revision(src);
  if (hash) {
    params.set("revision", hash);
  }
  return `/sharp/image?${params}`;
}

/**
 * Returns a hash of the content of a local image (e.g. "/images/foo.jpg" in "public"),
 * so its URL changes only with the file. Remote images and missing files get none.
 *
 * @param {string} src
 */
function revision(src) {
  if (!revisions.has(src)) {
    let hash;
    if (src.startsWith("/images/")) {
      try {
        const file = readFileSync(join(process.cwd(), "public", src));
        hash = createHash("sha256").update(file).digest("base64url").slice(0, 8);
      } catch {
        /* empty */
      }
    }
    revisions.set(src, hash);
  }
  return revisions.get(src);
}
