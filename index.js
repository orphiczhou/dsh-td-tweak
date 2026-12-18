/**
 * Host half of the td-tweak bundle.
 *
 * Deliberately empty: this bundle is pure Client-side CSS (see `client.js`).
 * The Host half exists only so the Loader has an entry to load.
 *
 * Same convention as region-probe: keep this a namespace plugin — a stray
 * `export default` would make the Loader's unwrapExports collapse the module.
 */
export const name = 'td-tweak'

export function apply() {}
