import { html } from "jsx-async-runtime";
import CodeBlock from "../@helpers/CodeBlock";
import KeepScroll from "../@helpers/KeepScroll";
import requestSignal from "../@helpers/requestSignal";
import sleep from "../@helpers/sleep";
import Layout from "../Layout";
import { COLUMNS, ROWS } from "./board";
import { LEVELS, isComputersTurn, openColumns, parseGame, toLink } from "./game";
import think, { outcome } from "./think";

/** Time for the last disc to fall before the computer answers. */
const FALL = 700;

/** Time to watch the bars after each round, as the first ones take less than a millisecond. */
const PAUSE = 90;

const SNIPPET = `
async function* Computer({ game }) {
  for (const thought of think(game.board)) {
    // Later rules win over earlier ones, so the bars move.
    yield <style>{\`.cf-bars { --bar-3: \${thought.scores[3]} }\`}</style>;
  }
  yield <Disc column={game.answer} />;
}

<div class="cf-board">
  <Discs game={game} />     {/* sent right away */}
  <Computer game={game} />  {/* sent bit by bit while it thinks */}
  <Columns game={game} />   {/* links for your next move, sent at the end */}
</div>
`;

/**
 * @this {import("../types").ThisContext}
 * @param {import("../types").RouteProps} props
 */
export default function ({ request, reply }) {
  // The components below run one after another, so they see what the computer has added to it.
  const game = parseGame(/** @type {Record<string, unknown>} */ (request.query));
  const { discs, level, computer } = game;
  const newGame = { ...game, discs: [] };
  const yourLast = discs.findLastIndex((_, index) => index % 2 !== computer);
  const before = { ...game, discs: discs.slice(0, Math.max(0, yourLast)) };

  return (
    <Layout
      title="Connect Four"
      description="Play Connect Four against the server: without client-side JavaScript, and you can watch it think."
      css="/connect-four/index.css"
      // Every game has its own URL, there are far too many of them for search engines.
      robots={discs.length ? "noindex,nofollow" : ""}
    >
      <h1>Connect Four</h1>
      <p class="lead">
        Play against the server and watch it think: the game runs without JavaScript in your
        browser, every move is just a link.
      </p>
      <p>
        The URL holds the whole game: <code>?moves=4453</code> means that the discs were dropped
        into the columns 4, 4, 5 and 3. So the server doesn't have to remember anything, the back
        button takes back a move, and you can send your game to a friend. The computer always
        answers the same move the same way.
      </p>
      <p>
        When you click a column, your disc is sent at once and falls. Meanwhile, the computer tries
        all moves, all answers to them, and so on, looking one move further ahead in each round. An{" "}
        <code>async function*</code> component streams what it finds as tiny{" "}
        <code>&lt;style&gt;</code> elements which move the bars above the board. Its own disc comes
        next, and finally the links for your next move.
      </p>
      <CodeBlock language="jsx">{SNIPPET}</CodeBlock>
      <p>
        On the level <em>Hard</em>, the computer examines up to a million positions per move. That
        would block the server for everybody else, so the search is a generator, too: it pauses
        every few milliseconds to let other requests pass. The only script of this page keeps your
        scroll position from one move to the next.
      </p>

      <section class="cf-game" id="game" aria-label="Connect Four">
        <header class="cf-bar">
          <nav class="cf-pills" aria-label="Level">
            {LEVELS.map((item) => (
              <a
                href={toLink({ ...game, level: item })}
                rel="nofollow"
                aria-current={item === level ? "page" : undefined}
              >
                {item.name}
              </a>
            ))}
          </nav>
          <nav class="cf-pills" aria-label="New game, started by">
            <a
              href={toLink({ ...newGame, computer: 1 })}
              rel="nofollow"
              aria-current={computer === 1 ? "page" : undefined}
            >
              You start
            </a>
            <a
              href={toLink({ ...newGame, computer: 0 })}
              rel="nofollow"
              aria-current={computer === 0 ? "page" : undefined}
            >
              Computer starts
            </a>
          </nav>
          <nav class="cf-pills" aria-label="Game">
            <a href={toLink(before)} rel="nofollow">
              Take back
            </a>
            <a href={toLink(newGame)} rel="nofollow">
              New game
            </a>
          </nav>
        </header>
        <KeepScroll within=".cf-game" />

        <div class="cf-table">
          {isComputersTurn(game) && (
            <p class="cf-status cf-thinking">
              <strong>The computer is thinking…</strong>
              <span>Watch the bars: the higher, the better the column.</span>
            </p>
          )}
          <dl class="cf-stats">
            <div>
              <dt>Moves ahead</dt>
              <dd class="cf-depth" />
            </div>
            <div>
              <dt>Positions examined</dt>
              <dd class="cf-positions" />
            </div>
            <div>
              <dt>Thinking time</dt>
              <dd class="cf-time" />
            </div>
          </dl>
          <div class="cf-bars" aria-hidden="true">
            {Array.from({ length: COLUMNS }, (_, column) => (
              <i style={`--bar: var(--bar-${column}, 0); --tint: var(--tint-${column}, #22d3c5)`} />
            ))}
          </div>
          <div class="cf-board" style={`--columns: ${COLUMNS}; --rows: ${ROWS}`}>
            {discs.map((disc, index) => (
              <Disc
                {...disc}
                computer={index % 2 === computer}
                falls={index === yourLast && index === discs.length - 1}
              />
            ))}
            <div class="cf-front" />
            {isComputersTurn(game) && <Computer game={game} signal={requestSignal(reply)} />}
            <Columns game={game} />
            <Four game={game} />
          </div>
          <Status game={game} />
        </div>
      </section>
    </Layout>
  );
}

/** Streams the thoughts of the computer, then makes its move. */
async function* Computer({ game, signal }) {
  const { board, discs, level } = game;
  const start = performance.now();
  const thinking = think(board, level);
  /** @type {import("./think").Thought} */
  let thought;
  let depth = 0;
  let time = 0;
  while (true) {
    const resumed = performance.now();
    const { done, value } = thinking.next();
    time += performance.now() - resumed;
    if (value) {
      thought = value;
      yield <Thought {...thought} time={time} />;
    }
    if (done) {
      break;
    }
    if (value && value.depth > depth) {
      depth = value.depth;
      await sleep(PAUSE, signal);
    } else {
      // Lets other requests pass. This also stops the search if the visitor has left.
      signal.throwIfAborted();
      await new Promise((resolve) => setImmediate(resolve));
    }
  }
  await sleep(Math.max(0, start + FALL - performance.now()), signal);

  const disc = { column: thought.best, row: board.heights[thought.best] };
  game.over = board.drop(disc.column) || openColumns({ board, over: false }).every((open) => !open);
  game.discs = [...discs, disc];
  game.thought = thought;
  yield <Disc {...disc} computer={true} falls={true} />;
}

/** Moves the bars above the board and updates the numbers next to it. */
function Thought({ scores, depth, positions, time }) {
  const rules = scores.flatMap((score, column) => {
    if (score === undefined) {
      return [];
    }
    const sure = outcome(score);
    const bar = sure ? Number(sure.won) : 1 / (1 + Math.exp(-score / 60));
    const tint = sure ? (sure.won ? "#facc15" : "#ef4444") : "#22d3c5";
    return `--bar-${column}: ${bar.toFixed(3)}; --tint-${column}: ${tint};`;
  });
  return (
    <style>
      {html(`
        .cf-bars { ${rules.join(" ")} }
        .cf-depth::before { content: "${depth}" }
        .cf-positions::before { content: "${positions.toLocaleString("en-US")}" }
        .cf-time::before { content: "${Math.ceil(time)} ms" }
      `)}
    </style>
  );
}

function Disc({ column, row, computer, falls }) {
  return (
    <i
      class={`cf-disc${computer ? " cf-computer" : ""}${falls ? " cf-falls" : ""}`}
      style={`${toArea(column, row)}; --fall: ${ROWS - row}`}
    />
  );
}

/** A link for each column, or just its description if the game is over or the column is full. */
function Columns({ game }) {
  const { board, discs, computer } = game;
  return openColumns(game).map((open, column) => {
    const content = discs.flatMap((disc, index) =>
      disc.column === column ? (index % 2 === computer ? "computer" : "you") : [],
    );
    const label = `Column ${column + 1}: ${content.join(", ") || "empty"}`;
    const style = `grid-area: 1 / ${column + 1} / -1`;
    return open ? (
      <a
        class="cf-column"
        style={`${style}; --row: ${ROWS - board.heights[column]}`}
        href={toLink({ ...game, discs: [...discs, { column }] })}
        rel="nofollow"
        aria-label={`${label}. Drop a disc`}
      />
    ) : (
      <span class="cf-column" style={style} role="img" aria-label={label} />
    );
  });
}

/** Marks the four connected discs. */
function Four({ game }) {
  return game.board
    .connected()
    .map(({ column, row }) => <i class="cf-four" style={toArea(column, row)} />);
}

/** Replaces "The computer is thinking…". */
function Status({ game }) {
  const { board, discs, over, computer, thought } = game;
  const last = discs.at(-1);
  const played = thought && `The computer has played column ${last.column + 1}.`;

  if (over) {
    const won = board.connected().length > 0;
    const computerWon = won && (discs.length - 1) % 2 === computer;
    return (
      <p class="cf-status">
        <strong>
          {!won ? "It's a draw!" : computerWon ? "The computer wins!" : "You win! 🎉"}
        </strong>
        <span>
          {computerWon ? "Take back your last move, or start a new game." : "Well played."}
        </span>
      </p>
    );
  }

  const sure = thought && outcome(thought.scores[thought.best]);
  // Both players take turns, so the winner of the last disc has half of them.
  const moves = sure && Math.ceil((sure.size - board.size) / 2);
  return (
    <p class="cf-status">
      <strong>Your turn</strong>
      <span>
        {played ?? "Drop your disc into a column."}{" "}
        {sure &&
          (sure.won
            ? `It knows how to win in ${moves} ${moves === 1 ? "move" : "moves"}!`
            : "It has found out that you can win!")}
      </span>
    </p>
  );
}

const toArea = (column, row) => `grid-area: ${ROWS - row} / ${column + 1}`;
