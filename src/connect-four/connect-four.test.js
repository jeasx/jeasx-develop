import assert from "node:assert/strict";
import { test } from "node:test";
import Board, { COLUMNS } from "./board";
import { LEVELS, isComputersTurn, openColumns, parseGame, toLink } from "./game";
import think, { outcome } from "./think";

/** Thinks without pauses. */
function answer(moves, level = LEVELS[2]) {
  const thinking = think(parseGame({ moves }).board, level);
  while (true) {
    const { done, value } = thinking.next();
    if (done) {
      return value;
    }
  }
}

test("finds four in all directions", () => {
  assert.deepEqual(parseGame({ moves: "1213141" }).board.connected().length, 4, "upright");
  assert.equal(parseGame({ moves: "1122334" }).board.connected().length, 4, "flat");
  assert.equal(parseGame({ moves: "12233434454" }).board.connected().length, 4, "rising");
  assert.equal(parseGame({ moves: "76655454434" }).board.connected().length, 4, "falling");
  // The last three discs of a column and the first one of the next are no line.
  assert.equal(parseGame({ moves: "4142434" }).board.connected().length, 4);
  assert.equal(parseGame({ moves: "123123123" }).board.connected().length, 0);
});

test("takes back moves completely", () => {
  const board = new Board();
  const moves = [3, 3, 2, 4, 2, 2, 5, 3, 0, 6, 1, 1];
  const states = moves.map((column) => {
    const state = structuredClone({ ...board });
    board.drop(column);
    return state;
  });
  while (moves.length) {
    board.undo(moves.pop());
    assert.deepEqual(structuredClone({ ...board }), states.pop());
  }
});

test("reads a game from the URL and ignores what isn't possible", () => {
  const columns = (moves) =>
    parseGame({ moves })
      .discs.map(({ column }) => column + 1)
      .join("");
  assert.equal(columns("4453"), "4453");
  assert.equal(columns("44444444"), "444444", "the column is full");
  assert.equal(columns("44x3"), "44");
  assert.equal(columns("1122334567"), "1122334", "the game is over");
  assert.equal(columns(["4", "4"]), "");
  assert.equal(columns(undefined), "");
  assert.equal(parseGame({ level: "constructor" }).level.id, "medium");
});

test("turns a game into a link", () => {
  const query = { moves: "4453", level: "hard", start: "computer" };
  const link = toLink(parseGame(query));
  assert.equal(link, "?moves=4453&level=hard&start=computer#game");
  assert.equal(toLink(parseGame({})), "?#game");
});

test("knows whose turn it is", () => {
  assert.equal(isComputersTurn(parseGame({})), false);
  assert.equal(isComputersTurn(parseGame({ moves: "4" })), true);
  assert.equal(isComputersTurn(parseGame({ start: "computer" })), true);
  assert.equal(isComputersTurn(parseGame({ moves: "1122334" })), false, "the game is over");
  assert.deepEqual(openColumns(parseGame({ moves: "1122334" })), Array(COLUMNS).fill(false));
});

test("wins if possible and prevents the win of the other player on all levels", () => {
  for (const level of LEVELS) {
    assert.equal(answer("121314", level).best, 0, `${level.id} wins`);
    assert.equal(answer("12131", level).best, 0, `${level.id} blocks`);
  }
});

test("sees a sure win in advance", () => {
  // Two discs in the middle of an empty row: a third one next to them can't be stopped.
  const { scores, best } = answer("4454");
  assert.ok(best === 2 || best === 4 || best === 5, `column ${best + 1}`);
  assert.equal(outcome(scores[best])?.won, true);
  // The other way round, the player who has to answer knows about it.
  assert.deepEqual(outcome(answer("1213141".slice(0, 6)).scores[0]), { won: true, size: 7 });
  assert.equal(outcome(12), undefined);
});

test("answers the same every time and leaves the board as it was", () => {
  const { board } = parseGame({ moves: "44353" });
  const before = structuredClone({ ...board });
  const thinking = think(board, LEVELS[2]);
  let steps = 0;
  let step;
  do {
    step = thinking.next();
    steps++;
  } while (!step.done);
  assert.deepEqual(structuredClone({ ...board }), before);
  assert.deepEqual(step.value, answer("44353"));
  assert.ok(step.value.positions < LEVELS[2].positions * 1.5);
  assert.ok(steps > 100, "pauses often enough");
});

test("knows full columns and the end of the game", () => {
  assert.equal(answer("444444").scores[3], undefined);
  // A full board without four in a line.
  const draw = "121212212121343434434343565656656565777777";
  const game = parseGame({ moves: draw });
  assert.equal(game.discs.length, 42);
  assert.equal(game.board.connected().length, 0);
  assert.equal(game.over, true);
  const last = answer(draw.slice(0, 41));
  assert.equal(last.best, 6);
  assert.ok(last.scores[6] === 0, "a draw");
});
