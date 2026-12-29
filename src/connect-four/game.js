import Board, { CELLS, COLUMNS } from "./board";

/** How far the computer looks ahead, and how many positions it may examine at most. */
export const LEVELS = [
  { id: "easy", name: "Easy", depth: 2, positions: 100_000 },
  { id: "medium", name: "Medium", depth: 5, positions: 100_000 },
  { id: "hard", name: "Hard", depth: CELLS, positions: 1_000_000 },
];

/**
 * Reads a game from the query of the URL, e.g. "?moves=4453&level=hard". The moves are the
 * columns of all discs in turn. Everything after a move which isn't possible is ignored.
 *
 * @param {Record<string, unknown>} query
 */
export function parseGame({ moves, level, start }) {
  const board = new Board();
  /** @type {{ column: number, row: number }[]} */
  const discs = [];
  let over = false;
  for (const digit of typeof moves === "string" ? moves : "") {
    const column = "1234567".indexOf(digit);
    if (over || column < 0 || !board.isOpen(column)) {
      break;
    }
    discs.push({ column, row: board.heights[column] });
    over = board.drop(column) || board.size === CELLS;
  }
  return {
    board,
    discs,
    over,
    level: LEVELS.find(({ id }) => id === level) ?? LEVELS[1],
    /** The player who starts has the even discs: 0, 2, 4, … */
    computer: start === "computer" ? 0 : 1,
  };
}

/**
 * Turns a game into a link, the opposite of parseGame().
 *
 * @param {{ discs: { column: number }[], level: { id: string }, computer: number }} game
 */
export function toLink({ discs, level, computer }) {
  const query = new URLSearchParams();
  if (discs.length) {
    query.set("moves", discs.map(({ column }) => column + 1).join(""));
  }
  if (level !== LEVELS[1]) {
    query.set("level", level.id);
  }
  if (computer === 0) {
    query.set("start", "computer");
  }
  // Without JavaScript, the anchor brings the reloaded page back to the board (see KeepScroll).
  return `?${query}#game`;
}

/** Whether it's the turn of the computer. */
export const isComputersTurn = ({ board, over, computer }) => !over && board.size % 2 === computer;

/** The columns which can still be played. */
export const openColumns = ({ board, over }) =>
  Array.from({ length: COLUMNS }, (_, column) => !over && board.isOpen(column));
