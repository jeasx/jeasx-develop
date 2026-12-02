/**
 * Parses a whole number from user input (e.g. a query parameter or form field) and keeps it
 * between min and max. Missing or invalid values (and 0) become the fallback, so tampered
 * input always ends up as a valid number.
 *
 * @param {unknown} value
 * @param {{ min: number, max: number, fallback?: number }} options Fallback defaults to min.
 */
export default function toInt(value, { min, max, fallback = min }) {
  return Math.min(Math.max(Math.trunc(Number(value)) || fallback, min), max);
}
