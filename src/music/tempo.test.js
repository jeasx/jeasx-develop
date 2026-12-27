import assert from "node:assert/strict";
import { test } from "node:test";
import { toBeat, toSeconds } from "./tempo";

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);

test("a constant tempo", () => {
  near(toSeconds([[0, 120]], 8), 4);
  near(toBeat([[0, 120]], 4), 8);
});

test("a changing tempo", () => {
  /** @type {import("./tempo").Tempos} */
  const tempos = [
    [0, 60],
    [10, 120],
    [20, 120],
    [30, 40],
  ];
  // Adding up many small steps gives the same time.
  let sum = 0;
  for (let beat = 0.0005; beat < 10; beat += 0.001) {
    sum += (60 / (60 + 6 * beat)) * 0.001;
  }
  assert.ok(Math.abs(toSeconds(tempos, 10) - sum) < 1e-4);
  near(toSeconds(tempos, 20) - toSeconds(tempos, 10), 5);
  near(toSeconds(tempos, 34) - toSeconds(tempos, 30), 6);

  let last = -1;
  for (let beat = 0; beat <= 40; beat += 0.25) {
    const seconds = toSeconds(tempos, beat);
    assert.ok(seconds > last);
    near(toBeat(tempos, seconds), beat);
    last = seconds;
  }
});
