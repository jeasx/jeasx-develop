import hashedPath from "../@helpers/hashedPath";

/**
 * Leads to the script of "[browser].jsx". Browsers cache the file itself, so this route is what
 * makes each race wait for the network, like on the first visit.
 *
 * @param {import("../types").RouteProps} props
 */
export default function ({ reply }) {
  return reply.redirect(hashedPath("/rendering-race/app/index.js"));
}
