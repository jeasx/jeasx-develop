// The notes and their changes, shared by the server and the service worker.
import textField from "../@helpers/textField";

/** @typedef {{ id: string, text: string, color: string }} Note */
/** @typedef {Note | { remove: string }} Change A new note, or the id of a note to delete. */

export const PATH = "/offline";
export const COLORS = ["yellow", "pink", "blue", "green"];
export const MAX_LENGTH = 200;

/** How many changes the service worker sends at once. */
export const MAX_CHANGES = 100;

/** Encoded size of all notes, so they fit into a signed cookie (see "../@helpers/cookies.js"). */
const MAX_SIZE = 3600;

/** @type {Note[]} */
export const DEFAULT_NOTES = [
  { id: "welcome", text: "Go offline and add a note.\nIt still works!", color: "yellow" },
  { id: "reload", text: "Reload the page while you are offline.", color: "blue" },
];

/**
 * Turns the fields of a submitted form into a change. A new note gets its id here, once:
 * if a change is sent again, as its answer got lost, the note isn't added twice.
 *
 * @param {Record<string, unknown>} fields
 * @returns {Change | undefined} undefined if there is nothing to change, e.g. for an empty text
 */
export function toChange(fields) {
  const remove = textField(fields["remove"]);
  return remove ? { remove } : toNote({ ...fields, id: crypto.randomUUID() });
}

/**
 * Applies a change to the notes. The oldest notes make room for a new one. The service worker
 * has no cookie to fill, but follows the same rule, so it never shows notes the server drops.
 *
 * @param {Note[]} notes
 * @param {unknown} change Comes from a form or a request, so it can be anything.
 * @returns {Note[]}
 */
export function reduce(notes, change) {
  const fields = /** @type {Record<string, unknown>} */ (change ?? {});
  if (fields["remove"]) {
    return notes.filter(({ id }) => id !== fields["remove"]);
  }
  const note = toNote(fields);
  if (!note || notes.some(({ id }) => id === note.id)) {
    return notes;
  }
  const next = [note, ...notes];
  while (next.length > 1 && encodeURIComponent(JSON.stringify(next)).length > MAX_SIZE) {
    next.pop();
  }
  return next;
}

/**
 * Returns a valid note, or undefined if there is no text or no usable id.
 *
 * @param {Record<string, unknown>} fields
 * @returns {Note | undefined}
 */
export function toNote({ id, text, color }) {
  // Forms send line breaks as "\r\n", but the limit of a <textarea> counts them as one character.
  const trimmed = textField(text).replaceAll("\r\n", "\n").trim().slice(0, MAX_LENGTH);
  // The id is also used as a CSS name (see Notes.jsx), so only allow harmless characters.
  if (!trimmed || typeof id !== "string" || !/^[\w-]{1,36}$/.test(id)) {
    return undefined;
  }
  return { id, text: trimmed, color: COLORS.find((name) => name === color) ?? COLORS[0] };
}
