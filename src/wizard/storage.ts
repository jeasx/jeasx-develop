// Answers and the finished booking live in signed cookies, only sent to the wizard
// (see "../@helpers/cookies.js"). Nothing is stored on the server.
import type { FastifyReply, FastifyRequest } from "fastify";
import { randomBytes } from "node:crypto";
import { readObjectCookie, writeJsonCookie } from "../@helpers/cookies";
import type { Data } from "./domain/types";

export type Booking = { ref: string; bookedAt: string; data: Data };

// Clearing a cookie needs the same path as setting it.
const COOKIE = { path: "/wizard", signed: true };

export function loadAnswers(request: FastifyRequest): Data {
  return (readObjectCookie(request, "data") as Data) ?? {};
}

/**
 * Returns false if the answers are too large for a cookie: the browser would drop it.
 */
export function saveAnswers(reply: FastifyReply, data: Data) {
  return writeJsonCookie(reply, "data", data, COOKIE.path);
}

/**
 * Turns the answers into a booking: they move to a cookie of their own, which the
 * confirmation page reads, so a new booking starts empty. Returns false and keeps the
 * answers if the booking, which is a bit larger, doesn't fit into its cookie.
 */
export function book(reply: FastifyReply, data: Data) {
  const booking: Booking = {
    ref: reference(),
    bookedAt: new Date().toISOString(),
    data,
  };
  if (!writeJsonCookie(reply, "booking", booking, COOKIE.path)) {
    return false;
  }
  reply.clearCookie("data", COOKIE);
  return true;
}

export function loadBooking(request: FastifyRequest): Booking | undefined {
  const booking = readObjectCookie(request, "booking");
  return typeof booking?.ref === "string" ? (booking as Booking) : undefined;
}

/** A booking reference like "JX7K2QF", without easily confused characters like 0/O or 1/I. */
function reference() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  return "JX" + [...randomBytes(5)].map((byte) => alphabet[byte % alphabet.length]).join("");
}
