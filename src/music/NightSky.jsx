import { seededRandom } from "../@helpers/random";

const [WIDTH, HEIGHT] = [1000, 400];

/**
 * A night for each song: the seed places the moon and the stars, raises the mountains and picks
 * the color.
 *
 * @param {{ seed: number }} props
 */
export default function NightSky({ seed }) {
  const random = seededRandom(seed);
  const between = (low, high) => Math.round(low + random() * (high - low));
  const hue = between(190, 330);
  // Phones only see the middle of the picture, between the title and the button.
  const moon = { x: between(470, 600), y: between(45, 80), r: between(22, 38) };
  const shadow = between(-30, 30);
  return (
    <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <defs>
        <linearGradient id="mu-sky" x2="0" y2="1">
          <stop stop-color={`hsl(${hue} 65% 9%)`} />
          <stop offset="0.45" stop-color={`hsl(${hue + 35} 55% 34%)`} />
        </linearGradient>
        <linearGradient id="mu-ground" x2="0" y2="1">
          <stop stop-color={`hsl(${hue} 50% 12%)`} />
          <stop offset="0.6" stop-color={`hsl(${hue} 60% 5%)`} />
        </linearGradient>
        <radialGradient id="mu-glow">
          <stop stop-color="#fff6dc" stop-opacity="0.45" />
          <stop offset="1" stop-color="#fff6dc" stop-opacity="0" />
        </radialGradient>
        <mask id="mu-phase">
          <circle cx={moon.x} cy={moon.y} r={moon.r} fill="#fff" />
          <circle cx={moon.x + shadow} cy={moon.y - 8} r={moon.r * 0.9} fill="#000" />
        </mask>
      </defs>
      <rect width={WIDTH} height={HEIGHT} fill="url(#mu-sky)" />
      {Array.from({ length: 90 }, () => (
        <circle
          cx={between(0, WIDTH)}
          cy={between(0, 130)}
          r={between(5, 16) / 10}
          fill="#fff"
          opacity={between(25, 95) / 100}
        />
      ))}
      <circle cx={moon.x} cy={moon.y} r={moon.r * 4} fill="url(#mu-glow)" />
      <circle cx={moon.x} cy={moon.y} r={moon.r} fill={`hsl(${hue + 10} 35% 28%)`} />
      <circle cx={moon.x} cy={moon.y} r={moon.r} fill="#fff6dc" mask="url(#mu-phase)" />
      <path d={mountains(random, 120, 50)} fill={`hsl(${hue + 20} 45% 22%)`} />
      <path d={mountains(random, 155, 35)} fill="url(#mu-ground)" />
    </svg>
  );
}

/** A mountain range: peaks and valleys in turns, at random heights. */
function mountains(random, top, size) {
  let path = `M0 ${HEIGHT}V${top + size}`;
  let isPeak = true;
  for (let x = 0; x < WIDTH; isPeak = !isPeak) {
    x += Math.round(40 + random() * 70);
    const y = Math.round(top + (isPeak ? random() * 0.5 : 0.6 + random() * 0.4) * size);
    path += `L${x} ${y}`;
  }
  return `${path}V${HEIGHT}z`;
}
