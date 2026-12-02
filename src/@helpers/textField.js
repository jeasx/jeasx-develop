/**
 * Returns a submitted field as string, cut to maxLength. Anything else (missing fields,
 * arrays of repeated fields, numbers of JSON bodies) becomes an empty string.
 *
 * @param {unknown} value
 * @param {number} [maxLength]
 */
export default function textField(value, maxLength = Infinity) {
  return typeof value === "string" ? value.slice(0, maxLength) : "";
}
