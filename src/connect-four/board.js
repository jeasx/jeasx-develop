export const COLUMNS = 7;
export const ROWS = 6;
export const CELLS = COLUMNS * ROWS;

/** The cells are numbered column by column, each from bottom to top. */
const toCell = (column, row) => column * ROWS + row;

/** All 69 ways to connect four, as lists of cells. */
const LINES = [];
for (let column = 0; column < COLUMNS; column++) {
  for (let row = 0; row < ROWS; row++) {
    for (const [right, up] of [
      [1, 0],
      [0, 1],
      [1, 1],
      [1, -1],
    ]) {
      const endColumn = column + 3 * right;
      const endRow = row + 3 * up;
      if (endColumn < COLUMNS && endRow >= 0 && endRow < ROWS) {
        LINES.push([0, 1, 2, 3].map((i) => toCell(column + i * right, row + i * up)));
      }
    }
  }
}

/** For each cell the numbers of the lines which cross it. */
const LINES_OF = Array.from({ length: CELLS }, (_, cell) =>
  LINES.flatMap((line, index) => (line.includes(cell) ? [index] : [])),
);

/** What 0 to 4 discs in a line are worth, as long as the other player has none in it. */
const VALUES = [0, 1, 6, 40, 0];

/**
 * A board which can take back moves. It counts the discs of both players for each line, so a
 * move only touches the few lines through its cell. That makes looking ahead fast.
 */
export default class Board {
  /** Number of discs in each column. */
  heights = new Uint8Array(COLUMNS);
  /** Discs of the player who starts and of the other one, for each line. */
  counts = [new Uint8Array(LINES.length), new Uint8Array(LINES.length)];
  /** Number of discs on the board. Even: it's the turn of the player who started. */
  size = 0;
  /** Who has the better lines: positive for the player who started. */
  balance = 0;

  /** @param {number} column */
  isOpen(column) {
    return this.heights[column] < ROWS;
  }

  /**
   * Drops a disc of the player whose turn it is.
   * @param {number} column
   * @returns {boolean} true if it connects four.
   */
  drop(column) {
    const player = this.size & 1;
    const mine = this.counts[player];
    const theirs = this.counts[1 - player];
    let gain = 0;
    let won = false;
    for (const line of LINES_OF[toCell(column, this.heights[column])]) {
      if (theirs[line] === 0) {
        gain += VALUES[mine[line] + 1] - VALUES[mine[line]];
      } else if (mine[line] === 0) {
        gain += VALUES[theirs[line]];
      }
      if (++mine[line] === 4) {
        won = true;
      }
    }
    this.balance += player ? -gain : gain;
    this.heights[column]++;
    this.size++;
    return won;
  }

  /**
   * Takes back the last disc, which has to be in this column.
   * @param {number} column
   */
  undo(column) {
    this.size--;
    this.heights[column]--;
    const player = this.size & 1;
    const mine = this.counts[player];
    const theirs = this.counts[1 - player];
    let gain = 0;
    for (const line of LINES_OF[toCell(column, this.heights[column])]) {
      mine[line]--;
      if (theirs[line] === 0) {
        gain += VALUES[mine[line] + 1] - VALUES[mine[line]];
      } else if (mine[line] === 0) {
        gain += VALUES[theirs[line]];
      }
    }
    this.balance -= player ? -gain : gain;
  }

  /** The cells of all connected fours, as columns and rows. Empty if nobody has won. */
  connected() {
    const cells = LINES.flatMap((line, index) =>
      this.counts.some((count) => count[index] === 4) ? line : [],
    );
    return [...new Set(cells)].map((cell) => ({
      column: Math.floor(cell / ROWS),
      row: cell % ROWS,
    }));
  }
}
