/**
 * Drawn signatures, as lines: strokes separated by a space, every point two
 * numbers of two base 64 characters each, across 0 to 2000 and down 0 to 1000.
 * api/cards/senders.py checks the same format.
 */
export type Point = readonly [number, number];
export const WIDTH = 2000;
export const HEIGHT = 1000;
const LIMIT = 1400;
const digits = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";

const pack = (n: number) => digits[n >> 6] + digits[n & 63];
const encode = (strokes: Point[][]) =>
  strokes.map((s) => s.map(([x, y]) => pack(Math.round(x)) + pack(Math.round(y))).join("")).join(" ");
export function decode(text: string): Point[][] {
  const at = (s: string, i: number) => digits.indexOf(s[i]) * 64 + digits.indexOf(s[i + 1]);
  return text
    .split(" ")
    .filter(Boolean)
    .map((s) => Array.from({ length: Math.floor(s.length / 4) }, (_, i) => [at(s, i * 4), at(s, i * 4 + 2)] as const));
}

/** Leaves out points that lie on the way anyway (Ramer, Douglas, Peucker). */
function thin(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points;
  const [a, b] = [points[0], points[points.length - 1]];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const length = dx * dx + dy * dy;
  let far = 0;
  let index = 0;
  for (let i = 1; i < points.length - 1; i++) {
    const [px, py] = [points[i][0] - a[0], points[i][1] - a[1]];
    const t = length ? Math.max(0, Math.min(1, (px * dx + py * dy) / length)) : 0;
    const distance = Math.hypot(px - t * dx, py - t * dy);
    if (distance > far) [far, index] = [distance, i];
  }
  if (far <= tolerance) return [a, b];
  return [...thin(points.slice(0, index + 1), tolerance).slice(0, -1), ...thin(points.slice(index), tolerance)];
}
/** As fine as it fits. Null if even the coarsest version is too long. */
export function store(strokes: Point[][]) {
  for (const tolerance of [3, 5, 8, 12, 18, 26, 40]) {
    const text = encode(strokes.map((s) => thin(s, tolerance)));
    if (text.length <= LIMIT) return text;
  }
  return null;
}

function curve(points: Point[], dx: number, dy: number) {
  const p = points.map(([x, y]) => [Math.round(x + dx), Math.round(y + dy)]);
  let d = `M${p[0]}`;
  for (let i = 1; i < p.length - 1; i++)
    d += `Q${p[i]} ${(p[i][0] + p[i + 1][0]) / 2} ${(p[i][1] + p[i + 1][1]) / 2}`;
  return d + `L${p[p.length - 1]}`;
}
/**
 * The strokes as a path. Drawn twice with a small shift, the line swells and
 * thins with its direction, like the nib of a pen.
 */
export function pathOf(strokes: Point[][], nib: number) {
  return strokes.map((s) => curve(s, 0, 0) + curve(s, nib, -nib)).join("");
}

/** A stored drawing, cropped to its lines and sized for a card. */
export function ink(text: string, small = false) {
  const strokes = decode(text);
  const points = strokes.flat();
  if (!points.length) return null;
  const [xs, ys] = [points.map((p) => p[0]), points.map((p) => p[1])];
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - left, Math.max(...ys) - top];
  // Written small or large, every signature gets about the same presence.
  const scale = Math.min((small ? 130 : 210) / (w || 1), (small ? 50 : 72) / (h || 1), 0.24);
  const edge = 4 / scale;
  return {
    d: pathOf(strokes, 1.1 / scale),
    box: [left - edge, top - edge, w + 2 * edge, h + 2 * edge].map((n) => n.toFixed(1)).join(" "),
    width: Math.round(w * scale + 8),
    height: Math.round(h * scale + 8),
  };
}
