import assert from "node:assert/strict";
import { test } from "node:test";
import testServer from "../@helpers/testServer";
import { book, loadBooking, saveAnswers } from "./storage";

const app = testServer(({ request, reply }) => {
  const length = Number(request.query["length"]);
  if (!length) {
    return loadBooking(request);
  }
  const data = { travelers: { email: "a".repeat(length) } };
  return { saved: saveAnswers(reply, data), booked: book(reply, data) };
});

/** Saves answers of the given length and books them. */
async function submit(length: number) {
  const response = await app.inject(`/wizard/review?length=${length}`);
  return { ...response.json(), cookies: response.cookies };
}

test("turns the answers into a booking", async () => {
  const { booked, cookies } = await submit(10);
  assert.equal(booked, true);
  assert.equal(cookies.find(({ name }) => name === "data").value, "");

  const booking = cookies.find(({ name }) => name === "booking");
  const loaded = await app.inject({ url: "/", cookies: { booking: booking.value } });
  assert.match(loaded.json().ref, /^JX/);
});

test("keeps the answers if the booking is too large", async () => {
  // The booking holds a bit more than the answers. Find a length where only they still fit.
  let length = 3800;
  let result = await submit(length);
  while (!result.saved) {
    result = await submit((length -= 10));
  }
  assert.equal(result.booked, false);
  assert.deepEqual(
    result.cookies.map(({ name }) => name),
    ["data"],
  );
  assert.notEqual(result.cookies[0].value, "");
});
