import { CELLS, COLUMNS } from "./board";

/** The value of a win, less the discs on the board by then: so the fastest win is the best. */
const WIN = 10_000;

/** Columns from the center to the sides: good moves first, so more of the others are skipped. */
const ORDER = [3, 2, 4, 1, 5, 0, 6];

/**
 * @typedef {object} Thought
 * @property {(number | undefined)[]} scores How good each column is, undefined if it's full.
 * @property {number} best The best column so far.
 * @property {number} depth How many moves it looked ahead.
 * @property {number} positions How many positions it has examined.
 */

/**
 * Finds the best move by trying all of them, all answers to them, and so on ("alpha-beta
 * search"). It looks one move further ahead in each round, until it reaches the given depth or
 * has examined enough positions. As it counts positions instead of seconds, the same board
 * always leads to the same move.
 *
 * It's a generator, as a long search would block the server for everybody else: it pauses every
 * few milliseconds, and the caller decides when it continues. A pause without a value is just
 * that, otherwise there is something new to show.
 *
 * @param {import("./board").default} board It's the turn of the player to think for.
 * @param {{ depth: number, positions: number }} limit
 * @returns {Generator<Thought | undefined, Thought>}
 */
export default function* think(board, limit) {
  const open = ORDER.filter((column) => board.isOpen(column));
  const maxDepth = Math.min(limit.depth, CELLS - board.size);
  let positions = 0;

  /** @type {Thought} */
  let result = { scores: Array(COLUMNS).fill(undefined), best: open[0], depth: 0, positions };

  for (let depth = 1; depth <= maxDepth; depth++) {
    const scores = [...result.scores];
    let best = open[0];
    for (const column of open) {
      let score = Infinity;
      if (board.drop(column)) {
        score = WIN - board.size;
      } else if (depth === 1 || board.size === CELLS) {
        score = -evaluate(board);
      } else {
        // The other player picks the answer which is the worst for us.
        for (const answer of ORDER) {
          if (board.isOpen(answer)) {
            const won = board.drop(answer);
            const value = won ? board.size - WIN : search(depth - 2, -Infinity, score);
            board.undo(answer);
            score = Math.min(score, value);
            yield;
            if (positions > limit.positions) {
              board.undo(column);
              // This round is incomplete, so the one before counts.
              return { ...result, positions };
            }
          }
        }
      }
      board.undo(column);
      scores[column] = score;
      if (score > /** @type {number} */ (scores[best]) || column === open[0]) {
        best = column;
      }
      yield { scores: [...scores], best, depth, positions };
    }
    result = { scores, best, depth, positions };
    // Nothing left to find out: it's won, or lost whatever happens.
    if (outcome(/** @type {number} */ (scores[best]))) {
      break;
    }
  }
  return { ...result, positions };

  /** How good the position is for the player whose turn it is, between alpha and beta. */
  function search(depth, alpha, beta) {
    positions++;
    if (depth === 0 || board.size === CELLS) {
      return evaluate(board);
    }
    let best = -Infinity;
    for (const column of ORDER) {
      if (board.isOpen(column)) {
        const won = board.drop(column);
        const score = won ? WIN - board.size : -search(depth - 1, -beta, -alpha);
        board.undo(column);
        best = Math.max(best, score);
        alpha = Math.max(alpha, best);
        if (alpha >= beta) {
          // The other player would never let it come to this, so skip the rest.
          break;
        }
      }
    }
    return best;
  }
}

/** An estimate for a position nobody has won yet, for the player whose turn it is. */
function evaluate(board) {
  if (board.size === CELLS) {
    return 0;
  }
  return board.size & 1 ? -board.balance : board.balance;
}

/**
 * Tells whether a score is a sure win or loss.
 * @param {number} score
 * @returns {{ won: boolean, size: number } | undefined} size: discs on the board by then.
 */
export function outcome(score) {
  return Math.abs(score) > WIN / 2 ? { won: score > 0, size: WIN - Math.abs(score) } : undefined;
}
