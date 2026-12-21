import assert from "node:assert/strict";
import { test } from "node:test";
import { calculatePace, formatDuration, formatSpeed } from "./pace";

test("calculates speed and times for all standard distances", () => {
  const result = calculatePace("5", "0");
  assert.equal(result.valid, true);
  if (!result.valid) return;

  assert.equal(result.paceInSeconds, 300);
  assert.equal(result.speed, 12);
  assert.deepEqual(
    result.times.map(({ seconds }) => seconds),
    [300, 1500, 3000, 6329.25, 12658.5, 15000],
  );
  assert.equal(formatDuration(result.times[3].seconds), "1:45:29");
  assert.equal(formatDuration(result.times[4].seconds), "3:30:59");
  assert.equal(formatDuration(result.times[5].seconds), "4:10:00");
});

test("rounds speed to two decimal places and formats race times", () => {
  const result = calculatePace("4", "30");
  assert.equal(result.valid, true);
  if (!result.valid) return;

  assert.equal(formatSpeed(result.speed), "13.33");
  assert.equal(formatDuration(result.times[2].seconds), "45:00");
});

test("formats durations below and above one hour", () => {
  assert.equal(formatDuration(0), "0:00");
  assert.equal(formatDuration(300), "5:00");
  assert.equal(formatDuration(59.6), "1:00");
  assert.equal(formatDuration(3599.6), "1:00:00");
  assert.equal(formatDuration(3661.2), "1:01:01");
});

test("rejects missing, malformed and zero paces", () => {
  const invalid = [
    ["", "0"],
    ["5", ""],
    ["-1", "0"],
    ["4.5", "0"],
    ["5", "60"],
    ["5", "-1"],
    ["0", "0"],
  ];

  for (const [minutes, seconds] of invalid) {
    assert.equal(calculatePace(minutes, seconds).valid, false);
  }
  assert.deepEqual(calculatePace("", "0"), {
    valid: false,
    error: "Enter both minutes and seconds.",
  });
  assert.deepEqual(calculatePace("0", "0"), {
    valid: false,
    error: "Pace must be greater than zero.",
  });
});
