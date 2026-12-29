import formBody from "../@helpers/formBody";
import { readNotes, writeNotes } from "./cookie";
import Notes from "./Notes";
import Shell from "./Shell";
import { DEFAULT_NOTES, PATH, reduce, toChange } from "./state";

/**
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  const notes = readNotes(request) ?? DEFAULT_NOTES;

  // Only reached without a service worker, which answers the forms itself.
  // Forms from other sites are rejected by the root guard (src/[...guard].js).
  if (request.method === "POST") {
    writeNotes(reply, reduce(notes, toChange(formBody(request))));
    // 303 makes the browser load the page with GET, so a reload doesn't send the form again.
    return reply.redirect(PATH, 303);
  }

  // The page depends on the cookie, so caches must not hand it to other visitors.
  reply.header("cache-control", "private, no-store");
  return (
    <Shell>
      <Notes notes={notes} />
    </Shell>
  );
}
