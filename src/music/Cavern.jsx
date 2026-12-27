import { seededRandom } from "../@helpers/random";

const [WIDTH, HEIGHT] = [1000, 400];

/**
 * The hall of the Mountain King. While the song plays, more and more trolls open their eyes, and
 * at the end the king wakes up. The styles do that with `--progress`, so there is no extra script.
 */
export default function Cavern() {
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <radialGradient id="mu-fire" cx="0.5" cy="0.36" r="0.5">
          <stop stop-color="#ffb347" />
          <stop offset="0.3" stop-color="#e2571e" />
          <stop offset="0.65" stop-color="#6b1a12" />
          <stop offset="1" stop-color="#1a0a0c" />
        </radialGradient>
        <linearGradient id="mu-crown" x2="0" y2="1">
          <stop stop-color="#ffd76a" />
          <stop offset="1" stop-color="#8a4a12" />
        </linearGradient>
        <linearGradient id="mu-floor" x2="0" y2="1">
          <stop stop-color="#1d0d0c" />
          <stop offset="0.6" stop-color="#080405" />
        </linearGradient>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="#1a0a0c" />
      <rect class="mu-fire" width={WIDTH} height={HEIGHT} fill="url(#mu-fire)" />
      <King />
      <path d={rocks(1, 0, 75)} fill="#12080a" />
      <path d={rocks(2, HEIGHT, -260)} fill="url(#mu-floor)" />
      {trolls().map((troll) => (
        <Troll {...troll} />
      ))}
    </svg>
  );
}

function King() {
  return (
    <g>
      <path
        d="M350 330C352 235 385 205 446 195C420 170 415 130 428 98Q500 78 572 98C585 130 580 170 554 195C615 205 648 235 650 330z"
        fill="#150809"
      />
      <path
        d="M426 102L416 50L450 74L474 38L500 68L526 38L550 74L584 50L574 102Q500 82 426 102z"
        fill="url(#mu-crown)"
      />
      <Eyes x={500} y={132} size={14} at={0.7} />
    </g>
  );
}

function Troll({ x, y, size, at }) {
  const place = (dx, dy) => `${Math.round(x + dx * size)} ${Math.round(y + dy * size)}`;
  return (
    <g>
      {/* A round head with two pointed ears */}
      <path
        d={`M${place(-2.4, 5)}Q${place(-2, 1.4)} ${place(-1.5, 0.8)}L${place(-2.6, -1)}L${place(-1.2, -0.7)}Q${place(0, -2.4)} ${place(1.2, -0.7)}L${place(2.6, -1)}L${place(1.5, 0.8)}Q${place(2, 1.4)} ${place(2.4, 5)}z`}
        fill="#0c0506"
      />
      <Eyes x={x} y={y} size={size * 0.3} at={at} />
    </g>
  );
}

/** A pair of eyes, which opens at a moment of the song from 0 to 1. */
function Eyes({ x, y, size, at }) {
  return (
    <g class="mu-eyes" style={`--at: ${at}`}>
      {[-1, 1].map((side) => (
        <ellipse
          cx={x + side * size * 1.7}
          cy={y}
          rx={size}
          ry={size * 0.65}
          transform={`rotate(${side * -14} ${x + side * size * 1.7} ${y})`}
          fill="#ffe14d"
        />
      ))}
    </g>
  );
}

/** The trolls stand on both sides of the road. The first two are awake from the start. */
function trolls() {
  const random = seededRandom(3);
  return Array.from({ length: 16 }, (_, index) => {
    const row = index % 4;
    const side = index < 8 ? -1 : 1;
    const place = 190 + (index % 8) * 38 + random() * 20;
    return {
      x: Math.round(WIDTH / 2 + side * place),
      y: Math.round(165 + (row % 2) * 34 + random() * 14),
      size: Math.round(13 + (row % 2) * 5 + random() * 4),
      at: index % 8 === 1 ? -1 : Math.round((0.05 + random() * 0.6) * 100) / 100,
    };
  }).sort((a, b) => a.y - b.y);
}

/** Pointed rocks, which grow from an edge. */
function rocks(seed, edge, size) {
  const random = seededRandom(seed);
  let path = `M0 ${edge}`;
  for (let x = 0; x < WIDTH;) {
    // Large rocks on the sides, small ones in the middle
    const side = Math.abs(x / WIDTH - 0.5) * 2;
    const tip = size * (0.72 + 0.28 * random()) * (size > 0 ? 0.25 + side : 0.75 + 0.25 * side);
    const width = 25 + random() * 45;
    path += `L${Math.round(x + width / 2)} ${Math.round(edge + tip)}`;
    x += width;
    path += `L${Math.round(x)} ${Math.round(edge + tip * (size > 0 ? 0.25 : 0.88))}`;
  }
  return `${path}L${WIDTH} ${edge}z`;
}
