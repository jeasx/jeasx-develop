/**
 * Wraps a load function, so each key is only loaded once: later calls for the same key get the
 * same promise, also while the first call is still running.
 *
 * @template K, V
 * @param {(key: K) => Promise<V>} load
 * @returns {(key: K) => Promise<V>}
 */
export function createLoader(load) {
  /** @type {Map<K, Promise<V>>} */
  const cache = new Map();
  return (key) => {
    if (!cache.has(key)) {
      cache.set(key, load(key));
    }
    return /** @type {Promise<V>} */ (cache.get(key));
  };
}

/**
 * A higher-order component: wraps a component, so it and all components below it find a loader
 * on "this[name]".
 * The loader is created for each request and thrown away after it, so visitors never share data.
 * The load function gets "this", e.g. to read the request or the current user.
 *
 * @template K, V
 * @param {string} name where to put the loader on "this", e.g. "user"
 * @param {(this: any, key: K) => Promise<V>} load
 * @returns {<P>(Component: (this: any, props: P) => JSX.Element) => (this: any, props: P) => JSX.Element}
 */
export function withLoader(name, load) {
  return (Component) =>
    function (props) {
      this[name] = createLoader((key) => load.call(this, key));
      return Component.call(this, props);
    };
}
