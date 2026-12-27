/**
 * Returns the parsed body of a request as an object. A JSON body can also be a number,
 * a string or null, which form handlers can't read fields from: then the body is empty.
 * Fields with objects are left out, as forms can't send them and converting one like
 * { "toString": 1 } to a string throws an error.
 *
 * @param {import("fastify").FastifyRequest} request
 * @returns {Record<string, unknown>}
 */
export default function formBody(request) {
  return request.body && typeof request.body === "object"
    ? Object.fromEntries(Object.entries(request.body).filter(([, value]) => isFormValue(value)))
    : {};
}

/** A single value, or a list of them for a repeated field. */
function isFormValue(value) {
  return Array.isArray(value) ? value.every(isSingle) : isSingle(value);
}

function isSingle(value) {
  return value === null || typeof value !== "object";
}
