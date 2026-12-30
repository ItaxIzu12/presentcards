// Movement as it is in the world: pendulums, waves, wings, falling leaves,
// rockets. Everything is a function of the seconds since its start and ends
// exactly in the finished drawing.
import { at, circle, dice, type El, group, type Kit, light, line, PACE, path, play, range, ride, round } from "./kit";

const clamp = (n: number) => Math.min(1, Math.max(0, n));
/** Where `t` stands between two moments, 0 to 1. */
export const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
/** Sets off and arrives softly. */
export const soft = (p: number) => p * p * p * (p * (p * 6 - 15) + 10);
/** Arrives softly. */
export const land = (p: number) => 1 - (1 - p) ** 3;
/** 1 while something moves, and down to 0 over its last seconds. */
export const calm = (t: number, end: number, last = 3.5) => soft(clamp((end - t) / last));

/** Hangs from its origin and swings until the air has stopped it. */
export function pendulum(start: number, degrees: number, period: number, seconds: number, ...children: El[]) {
  return ride(start, seconds, (t) => ({
    turn: degrees * Math.exp((-2.6 * t) / seconds) * Math.cos((t / period) * 2 * Math.PI) * calm(t, seconds, 2),
    opacity: span(t, 0, 0.7),
  }), ...children);
}

/** A leaf or petal: it glides from side to side and turns as it falls. */
export function falling(start: number, seconds: number, dx: number, dy: number, spin: number, ...children: El[]) {
  return ride(start, seconds, (t) => {
    const left = Math.max(0, 1 - t / seconds);
    const glide = Math.sin(left * 11);
    return {
      x: dx * left + glide * 26 * Math.sqrt(left) * (1 - (1 - left) ** 6),
      y: -dy * left + Math.cos(left * 22) * 5 * left - 5 * left,
      turn: spin * left + Math.cos(left * 11) * 34 * left,
      opacity: span(t, 0, 0.5),
    };
  }, ...children);
}

/** Rocks on the water while it comes in from the side. */
export function boat(start: number, seconds: number, from: number, ...children: El[]) {
  return ride(start, seconds, (t) => {
    const still = calm(t, seconds, 5);
    return {
      x: from * (1 - land(span(t, 0, seconds * 0.6))),
      y: Math.sin(t * 1.7) * 3.4 * still,
      turn: Math.sin(t * 1.7 + 1.1) * 3.2 * still,
      opacity: span(t, 0, 0.8),
    };
  }, ...children);
}

/** Birds beat their wings, glide, and beat them again. Each is x, y and half its span. */
export function birds(flock: [number, number, number][], color: string, start: number, seconds: number, [dx, dy]: [number, number]) {
  return play(start, seconds, (t) => {
    const way = 1 - land(t / seconds);
    const still = calm(t, seconds, 2.5);
    return line(flock.map(([x, y, s], i) => {
      const beat = Math.sin(t * 8.5 + i * 1.9) * clamp(0.75 + Math.sin(t * 0.9 + i) * 0.9) * still;
      const [cx, cy] = [x + dx * way, y + dy * way + Math.sin(t * 1.3 + i * 2) * 4 * still - beat * s * 0.12];
      const tip = beat * s * 0.62;
      return `M${round(cx - s)} ${round(cy + tip)}Q${round(cx - s * 0.45)} ${round(cy - s * 0.6 + tip * 0.2)} ${round(cx)} ${round(cy)}Q${round(cx + s * 0.45)} ${round(cy - s * 0.6 + tip * 0.2)} ${round(cx + s)} ${round(cy + tip)}`;
    }).join(""), color, 1.8, { opacity: round(span(t, 0, 1)) });
  });
}

/** Beats two wings that were drawn on both sides of the vertical through the origin. */
export function wings(start: number, seconds: number, speed: number, ...children: El[]) {
  return ride(start, seconds, (t) => ({ sx: 1 - calm(t, seconds, 1.5) * (0.42 + 0.42 * Math.cos(t * speed)) }), ...children);
}

/** Comes in on a winding way, as butterflies and bees do. */
export function flutter(start: number, seconds: number, [dx, dy]: [number, number], ...children: El[]) {
  return ride(start, seconds, (t) => {
    const left = Math.max(0, 1 - soft(t / seconds));
    return {
      x: dx * left + Math.sin(t * 1.9) * 26 * Math.sqrt(left) * span(t, 0, 1),
      y: dy * left + Math.sin(t * 2.7 + 1) * 15 * Math.sqrt(left),
      turn: Math.cos(t * 1.9) * 22 * Math.sqrt(left),
      opacity: span(t, 0, 0.6),
    };
  }, ...children);
}

/** Water: its crests run on, slow down and lie still. `draw` gets shift and rise. */
export function tide(start: number, seconds: number, speed: number, length: number, draw: (shift: number, rise: number, swell: number) => El) {
  return play(start, seconds, (t) => {
    const left = Math.abs(speed) * seconds * (1 - t / seconds) ** 1.7;
    const run = speed > 0 ? left % length : (length - (left % length)) % length;
    return draw(run, (1 - land(span(t, 0, 3))) * 46, 1 + 0.35 * Math.sin(t * 1.1) * calm(t, seconds));
  });
}

/** A taper goes from wick to wick. Each stop is the second its flame starts at, x and y. */
export function taper(k: Kit, stops: [number, number, number][], color: string): El {
  const start = stops[0]![0] - 1.1;
  const at0 = (s: number) => (s - start) * PACE;
  const seconds = at0(stops[stops.length - 1]![0]) + 1.8;
  const [first, last] = [stops[0]!, stops[stops.length - 1]!];
  const way: [number, number, number][] = [[0, first[1] + 130, first[2] - 90], ...stops.map(([s, x, y]): [number, number, number] => [at0(s), x, y]), [seconds, last[1] + 150, last[2] - 80]];
  return ride(start, seconds, (t) => {
    const n = Math.min(way.length - 2, way.findIndex((_, i) => i === way.length - 1 || t < way[i + 1]![0]));
    const [a, b] = [way[n]!, way[n + 1]!];
    const p = soft(span(t, a[0], b[0]));
    const between = n > 0 && n < way.length - 2;
    return {
      x: a[1] + (b[1] - a[1]) * p, y: a[2] + (b[2] - a[2]) * p - (between ? Math.sin(p * Math.PI) * 14 : 0) - 3,
      opacity: Math.min(span(t, 0, 0.4), 1 - span(t, seconds - 0.6, seconds)),
    };
  }, at(0, 0, { turn: 52 }, line("M0 0V-104", "#0d0610", 4, { opacity: 0.2, transform: "translate(3 4)" }), line("M0 -2V-104", color, 3)), k.glow(0, -5, 26, "#ffb648", 0.6), path("M0 2C-4.500 -2 -3 -8 0 -14C3 -8 4.500 -2 0 2Z", "#ffcf70"));
}

/** A rocket: it climbs, bursts, its stars fly out, sink and crackle. Without `stay` it burns out. */
export function rocket(k: Kit, r: number, color: string, start: number, seed: number, climb: number, stay = true): El {
  const d = dice(seed);
  const rays = range(30).map((i) => ({ a: (i / 30) * 6.283 + d(-0.05, 0.05), l: r * (i % 2 ? 1 : 0.68) * d(0.9, 1.05), size: d(0.8, 1.8), beat: d(0, 6.28) }));
  const lean = d(-16, 16);
  const up = 1.15;
  const seconds = stay ? 9 : up + 3;
  const ink = k.radial([[0, "#ffffff"], [0.45, light(color, 0.4)], [1, color]]);
  const [halo, core] = [k.glow(0, 0, r * 1.25, color, 0.34), k.glow(0, 0, r * 0.5, "#fff6e0", 0.95)];
  const see = (part: El, opacity: number): El => ({ ...part, attrs: { ...part.attrs, opacity: round(opacity) } });
  return play(start, seconds, (t) => {
    const age = t - up;
    const flying = age < 0;
    const p = 1 - (1 - span(t, 0, up)) ** 1.8;
    const spread = flying ? 0 : 1 - Math.exp(-3.4 * age) * (1 - span(age, 2, 5));
    const sink = soft(span(age, 0.2, 4));
    const fade = stay ? 1 : 1 - span(age, 1, 2.8);
    const tail = stay ? 0.07 : 0.07 + 0.9 * span(age, 0.3, 2.4);
    const point = (a: number, l: number, f: number) => [Math.cos(a) * l * spread * f, Math.sin(a) * l * spread * f + l * 0.14 * sink * f * f];
    const crackle = calm(t, seconds, 3) * span(age, 0.8, 1.6);
    return group(
      // The trail burns away behind the rocket.
      line(`M${round(lean * (1 - p) ** 2)} ${round(climb * (1 - Math.max(0, p - 0.34)))}Q${round(lean * 0.3)} ${round(climb * (1 - p * 0.8))} 0 ${round(climb * (1 - p))}`, light(color, 0.35), 1.6, { opacity: round(flying ? 0.9 : 0.9 * (1 - span(age, 0, 0.5))) }),
      circle(0, climb * (1 - p), 2.2, "#ffffff", { opacity: flying && t > 0 ? 1 : 0 }),
      see(halo, flying ? 0 : fade * (1 + 0.6 * (1 - span(age, 0, 0.8)))),
      see(core, flying ? 0 : stay ? 1 - 0.45 * soft(span(age, 0, 3)) : 1 - span(age, 0, 1.2)),
      line(flying ? "M0 0" : rays.map(({ a, l }) => {
        const [x, y] = point(a, l, 1);
        const [x0, y0] = point(a, l, tail);
        return `M${round(x0!)} ${round(y0!)}Q${round((x0! + x!) / 2)} ${round((y0! + y!) / 2 - l * 0.05 * sink)} ${round(x!)} ${round(y!)}`;
      }).join(""), ink, 1.25, { "stroke-opacity": round(0.9 * fade) }),
      ...rays.map(({ a, l, size, beat }, i) => {
        const [x, y] = point(a, l, 1.07);
        return circle(x!, y!, size, i % 3 ? light(color, 0.55) : "#ffffff", { opacity: round(flying ? 0 : fade * (1 - crackle * (0.5 + 0.5 * Math.sin(t * 19 + beat)))) });
      }),
    );
  });
}

/** Smoke from a chimney standing at the origin. */
export function smoke(start: number, seconds: number, size: number, color = "#ffffff") {
  return play(start, seconds, (t) => {
    const run = (seconds - t) * 0.16 * (0.4 + 0.6 * calm(t, seconds, 5));
    return group(...range(7).map((i) => {
      const p = (i / 7 + 1 - (run % 1)) % 1;
      const born = span(t, p * 5, p * 5 + 0.8);
      return circle(Math.sin(p * 6 + 0.4) * size * p * 1.5 + p * p * size * 3, -p * size * 9, size * (0.35 + p * 1.25), color, { opacity: round(0.42 * Math.sin(Math.PI * Math.min(1, p + 0.06)) * born) });
    }));
  });
}

/** Snow behind a window or over a village. */
export function snowfall(start: number, seconds: number, [x, y, w, hh]: number[], n: number, seed: number) {
  const d = dice(seed);
  const flakes = range(n).map(() => ({ x: d(4, w! - 4), y: d(0, hh!), r: d(0.8, 2.2), v: d(9, 20), beat: d(0, 6.28) }));
  return play(start, seconds, (t) => {
    const left = (seconds - t) * (0.5 + 0.5 * calm(t, seconds, 5));
    return group(...flakes.map((f) => {
      const down = (((f.y - left * f.v) % hh!) + hh!) % hh!;
      return circle(x! + f.x + Math.sin(down / 17 + f.beat) * 3.5, y! + down, f.r, "#ffffff", { opacity: round(0.9 * Math.min(1, down / 12, (hh! - down) / 12)) });
    }));
  });
}

/** Fireflies wander and pulse. */
export function fireflies(start: number, seconds: number, spots: [number, number][], color: string) {
  return play(start, seconds, (t) => {
    const go = calm(t, seconds, 4);
    return group(...spots.flatMap(([x, y], i) => {
      const [cx, cy] = [x + (Math.sin(t * 0.7 + i * 2) * 16 + Math.sin(t * 1.3 + i) * 7) * go, y + (Math.cos(t * 0.9 + i * 1.3) * 11) * go];
      const shine = span(t, i * 0.35, i * 0.35 + 1) * (1 - go * (0.45 + 0.45 * Math.sin(t * 2.1 + i * 1.7)));
      return [circle(cx, cy, 6, color, { opacity: round(shine * 0.2) }), circle(cx, cy, 1.9, "#fffbe0", { opacity: round(shine) })];
    }));
  });
}

/** Hot metal thrown off by a sparkler. Nothing of it stays. */
export function sparks(start: number, seconds: number, reach: number) {
  const d = dice(503);
  const all = range(54).map(() => ({ every: d(0.45, 0.95), lag: d(0, 1), a: d(0, 6.28), l: d(0.45, 1), w: d(0.8, 2) }));
  return play(start, seconds, (t) => group(...all.map(({ every, lag, a, l, w }, i) => {
    const turn = t / every + lag;
    const p = turn % 1;
    const way = a + Math.floor(turn) * 2.4;
    const at0 = (q: number) => { const s = reach * l * (1 - (1 - Math.max(0, q)) ** 2); return `${round(Math.cos(way) * s)} ${round(Math.sin(way) * s + q * q * 34)}`; };
    return line(`M${at0(p - 0.16)}L${at0(p)}`, i % 3 ? "#ffc65c" : "#ffffff", w, { opacity: round((1 - p) * calm(t, seconds, 2.5) * span(t, 0, 0.6)) });
  })));
}

/** A shooting star, once. */
export function meteor(start: number, x: number, y: number) {
  return ride(start, 1.3, (t) => ({ x: x - 190 * (t / 1.3), y: y + 74 * (t / 1.3), opacity: Math.sin((Math.PI * t) / 1.3) }),
    line("M0 0L66 -26", "#ffeccb", 1.1, { opacity: 0.5 }), line("M0 0L30 -12", "#ffffff", 1.8), circle(0, 0, 2.1, "#ffffff"));
}

/** Points along cubic curves, evenly spaced, for a thread and the needle that pulls it. */
export function along(from: [number, number], curves: number[][]) {
  const points: [number, number][] = [from];
  for (const [x1, y1, x2, y2, x3, y3] of curves) {
    const [x0, y0] = points[points.length - 1]!;
    for (let i = 1; i <= 24; i++) {
      const p = i / 24;
      const q = 1 - p;
      points.push([q ** 3 * x0 + 3 * q * q * p * x1! + 3 * q * p * p * x2! + p ** 3 * x3!, q ** 3 * y0 + 3 * q * q * p * y1! + 3 * q * p * p * y2! + p ** 3 * y3!]);
    }
  }
  const far = [0];
  for (let i = 1; i < points.length; i++) far.push(far[i - 1]! + Math.hypot(points[i]![0] - points[i - 1]![0], points[i]![1] - points[i - 1]![1]));
  /** x, y and direction in degrees, 0 being upwards. */
  return (p: number): [number, number, number] => {
    const goal = p * far[far.length - 1]!;
    const i = Math.min(points.length - 2, Math.max(0, far.findIndex((f) => f >= goal) - 1));
    const [a, b] = [points[i]!, points[i + 1]!];
    const f = clamp((goal - far[i]!) / (far[i + 1]! - far[i]!));
    return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (Math.atan2(b[0] - a[0], a[1] - b[1]) * 180) / Math.PI];
  };
}
