import { readListCookie, writeListCookie } from "../@helpers/cookies";
import { PATH, toNote } from "./state";

/**
 * Reads the notes of a visitor from a signed cookie. Returns undefined if there is none or if it
 * isn't valid anymore, e.g. as the server was restarted with another COOKIE_SECRET.
 *
 * @param {import("fastify").FastifyRequest} request
 */
export function readNotes(request) {
  return readListCookie(request, "notes")?.map(toNote).filter(Boolean);
}

/**
 * @param {import("fastify").FastifyReply} reply
 * @param {import("./state").Note[]} notes
 */
export function writeNotes(reply, notes) {
  writeListCookie(reply, "notes", notes, PATH);
}
