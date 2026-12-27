import cache from "../@helpers/cache";
import { fetchManifest } from "./registry";

// The first tree is the same for all visitors, so the server doesn't ask the registry again
// for each of them. Failed requests aren't kept: the next visitor tries again.
const cached = cache({ ttl: 10 * 60_000 });

/**
 * Loads a manifest like fetchManifest(), but shares it with all visitors. That's why it
 * takes no signal: a visitor who leaves must not abort the request for the others.
 *
 * @param {string} name
 */
export default function cachedManifest(name) {
  return cached(name, () => fetchManifest(name));
}
