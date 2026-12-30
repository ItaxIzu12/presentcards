// The precious ones: jewels, brass, crystal and porcelain. Built from flat
// facets with hard edges, so they stay sharp at any size.
import {
  at, circle, dark, dice, type Drawing, type El, ellipse, gleam, group, light, line, mix, move, path, play, range, rect, ride, round,
} from "./kit";
import { calm, land, pendulum, soft, span } from "./motion";

type Point = [number, number];
const TAU = Math.PI * 2;
const around = (r: number, a: number, cx = 0, cy = 0): Point => [round(cx + Math.cos(a) * r), round(cy + Math.sin(a) * r)];
const shape = (points: Point[]) => "M" + points.map((p) => p.join(" ")).join("L") + "Z";

/** A round brilliant seen from above, with its star of facets. */
function brilliant(r: number, tone = "#dfe9f2"): El {
  const outer = range(16).map((i) => around(r, (i / 16) * TAU));
  const inner = range(8).map((i) => around(r * 0.52, ((i + 0.5) / 8) * TAU));
  return group(
    circle(0, r * 0.14, r * 1.04, "#0d0610", { opacity: 0.22 }),
    ...outer.map((p, i) => {
      const next = outer[(i + 1) % 16]!;
      const near = inner[Math.floor(i / 2)]!;
      const lit = 0.5 - Math.sin(((i + 0.5) / 16) * TAU + 0.8) * 0.5;
      return path(shape([p, next, near]), mix(dark(tone, 0.45), "#ffffff", (lit + (i % 2) * 0.55) / 1.55));
    }),
    path(shape(inner), "#f9fcff"),
    path(shape([inner[4]!, inner[5]!, inner[6]!, [0, 0]]), "#ffffff"),
    path(shape([inner[0]!, inner[1]!, inner[2]!, [0, 0]]), dark(tone, 0.16)),
  );
}

/** A koi seen from above, its body bent along an arc of a circle. */
function koi(patches: [number, number, string][], base: string, beat = 0, force = 0): El {
  /** A wave runs from the head to the tail and grows on its way. */
  const wave = (t: number) => force * 15 * Math.max(0, t) ** 1.7 * Math.sin(beat - t * 5.2);
  const spine = (t: number): [Point, number] => {
    const a = -2.45 + t * 2.5;
    const [x, y] = [Math.cos(a) * (88 + wave(t)), Math.sin(a) * (88 + wave(t))];
    // The slope of the wave, so that fins and tail follow it.
    return [[x, y], a - (wave(t + 0.02) - wave(t - 0.02)) / 0.04 / 220];
  };
  // The snout is round, not cut off.
  const snout = (t: number) => (t < 0.12 ? Math.pow(1 - ((0.12 - t) / 0.12) ** 2, 0.42) : 1);
  const wide = (t: number) => snout(t) * 25 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.09 + t * 0.9)), 0.72) * (1 - t * 0.42) + 1.5;
  const strip = (from: number, to: number, left: (t: number) => number, right: (t: number) => number) => {
    const n = Math.max(8, Math.round((to - from) * 72));
    const side = (f: (t: number) => number, s: number) =>
      range(n + 1).map((i): Point => {
        const t = from + ((to - from) * i) / n;
        const [[x, y], a] = spine(t);
        return [round(x + Math.cos(a) * s * f(t)), round(y + Math.sin(a) * s * f(t))];
      });
    return shape([...side(left, 1), ...side(right, -1).reverse()]);
  };
  const body = strip(0, 1, wide, wide);
  const fin = (t: number, s: 1 | -1, size: number, lean: number) => {
    const [[x, y], a] = spine(t);
    const w = wide(t) * 0.82 * s;
    const d = `M0 -7C${8 * size} -12 ${27 * size} -4 ${31 * size} ${12 * size}C${24 * size} ${15 * size} ${9 * size} ${14 * size} 0 7Z`;
    return at(x + Math.cos(a) * w, y + Math.sin(a) * w, { turn: (a * 180) / Math.PI + (s === 1 ? 0 : 180) + lean + s * force * 13 * Math.sin(beat * 0.5 + size * 3) },
      path(d, base, { opacity: 0.72, stroke: "#ffffff", "stroke-width": 0.7 }),
      line(range(6).map((i) => `M2 ${-4 + i * 1.8}L${round((27 - i * 1.5) * size)} ${round((-3 + i * 3.1) * size)}`).join(""), dark(base, 0.3), 0.5, { opacity: 0.5 }));
  };
  const [[tx, ty], ta] = spine(1);
  const tail = "M-3 -4C-15 12 -26 34 -21 56C-10 47 -4 36 0 24C5 37 12 48 25 52C27 32 14 12 3 -4Z";
  const [[hx, hy], ha] = spine(0.1);
  return group(
    at(5, 13, {}, path(body, "#06231f", { opacity: 0.2 }), at(tx, ty, { turn: (ta * 180) / Math.PI }, path(tail, "#06231f", { opacity: 0.2 }))),
    fin(0.26, 1, 1.1, 34), fin(0.26, -1, 1.1, -34), fin(0.62, 1, 0.62, 40), fin(0.62, -1, 0.62, -40),
    at(tx, ty, { turn: (ta * 180) / Math.PI }, path(tail, base, { opacity: 0.8, stroke: "#ffffff", "stroke-width": 0.8 }), line("M-1 0C-8 18 -14 34 -17 48M-1 2C-5 18 -8 30 -10 42M1 2C6 18 11 30 16 42M1 0C10 16 18 30 22 46", dark(base, 0.25), 0.6, { opacity: 0.6 })),
    path(body, base),
    ...patches.map(([from, to, color], i) => path(strip(from, to, (t) => wide(t) * (0.98 - 0.42 * Math.abs(Math.sin(t * 17 + i))), (t) => wide(t) * (0.98 - 0.5 * Math.abs(Math.cos(t * 13 + i * 2)))), color)),
    // Scales: small arcs in rows along the body.
    line(range(17).flatMap((i) => {
      const t = 0.24 + i * 0.041;
      const [[x, y], a] = spine(t);
      return [-0.62, -0.22, 0.22, 0.62].map((o) => {
        const w = wide(t) * (o + (i % 2 ? 0.2 : 0)) * 0.95;
        const [px, py] = [x + Math.cos(a) * w, y + Math.sin(a) * w];
        const [ux, uy] = [Math.cos(a) * wide(t) * 0.2, Math.sin(a) * wide(t) * 0.2];
        const [vx, vy] = [-Math.sin(a) * 3.4, Math.cos(a) * 3.4];
        return `M${round(px - ux)} ${round(py - uy)}Q${round(px + vx)} ${round(py + vy)} ${round(px + ux)} ${round(py + uy)}`;
      });
    }).join(""), "#4a1a0c", 0.55, { opacity: 0.32 }),
    path(strip(0.06, 0.9, (t) => wide(t) * 0.12, (t) => wide(t) * 0.1), "#ffffff", { opacity: 0.34 }),
    path(strip(0.02, 0.94, (t) => wide(t), (t) => -wide(t) * 0.72), "#ffffff", { opacity: 0.3 }),
    line(body, "#ffffff", 0.8, { opacity: 0.65 }),
    at(hx, hy, { turn: (ha * 180) / Math.PI },
      circle(12, 0, 2.5, "#16110f"), circle(-12, 0, 2.5, "#16110f"), circle(12.6, -0.9, 0.8, "#ffffff"), circle(-11.4, -0.9, 0.8, "#ffffff"),
      line("M7 -9Q13 -15 17 -13M-7 -9Q-13 -15 -17 -13", dark(base, 0.4), 1)),
  );
}

export const grand: Record<string, Drawing> = {
  // An emerald in a frame of brilliants, let down on its chain.
  emerald: {
    height: 334,
    draw: (k) => {
      const gold = k.foil("gold");
      const oct = (w: number, hh: number): Point[] => {
        const c = Math.min(w, hh) * 0.42;
        return [[-w + c, -hh], [w - c, -hh], [w, -hh + c], [w, hh - c], [w - c, hh], [-w + c, hh], [-w, hh - c], [-w, -hh + c]].map(([x, y]) => [round(x!), round(y!)]);
      };
      const steps = [oct(62, 78), oct(53, 69), oct(43, 58), oct(32, 46)];
      // How bright each side of a step is; the light comes from the upper left.
      const side = [0.62, 0.3, 0.12, 0.2, 0.08, 0.34, 0.5, 0.86];
      const flip = [0.2, 0.55, 0.42, 0.1, 0.5, 0.15, 0.3, 0.45];
      const tone = (t: number) => (t < 0.5 ? mix("#04382b", "#0e8a63", t * 2) : mix("#0e8a63", "#b9f5d8", (t - 0.5) * 2));
      const halo = range(34).map((i): Point => {
        // Evenly along the outline of the frame.
        const frame = oct(73, 89);
        const lengths = frame.map((p, j) => Math.hypot(frame[(j + 1) % 8]![0] - p[0], frame[(j + 1) % 8]![1] - p[1]));
        let rest = (i / 34) * lengths.reduce((a, b) => a + b);
        let j = 0;
        while (rest > lengths[j]!) rest -= lengths[j++]!;
        const [a, b] = [frame[j]!, frame[(j + 1) % 8]!];
        const f = rest / lengths[j]!;
        return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      });
      const curve = (t: number, s: number): Point => {
        const u = 1 - t;
        return [u ** 3 * s * 214 + 3 * u * u * t * s * 150 + 3 * u * t * t * s * 60, u ** 3 * -14 + 3 * u * u * t * 34 + 3 * u * t * t * 78 + t ** 3 * 84];
      };
      const chain = [-1, 1].flatMap((s) => range(30).map((i) => {
        const [x, y] = curve(i / 30, s);
        const [nx, ny] = curve((i + 1) / 30, s);
        return at(200 + x, y, { turn: (Math.atan2(ny - y, nx - x) * 180) / Math.PI }, i % 6 === 3 ? brilliant(5.4) : ellipse(0, 0, 4.7, i % 2 ? 2.7 : 1.1, "none", { stroke: gold, "stroke-width": 1.5 }));
      }));
      return [
        k.glow(200, 190, 190, "#ffffff", 0.75),
        move("from", 0.1, chain, { "--y": "-120px", "--for": "1.6s" }),
        move("from", 0.3, [
          at(200, 84, {}, pendulum(1.5, 3.2, 3.1, 13, at(0, 122, {},
            path(shape(oct(82, 98)), "#1c1208", { opacity: 0.16, transform: "translate(5 15)" }),
            path(shape(oct(80, 96)), "#1c1208", { opacity: 0.22, transform: "translate(2 6)" }),
            path("M-9 -122H9L6 -94H-6Z", gold), circle(0, -121, 9, "none", { stroke: gold, "stroke-width": 3.4 }), at(0, -104, {}, brilliant(7.5)),
            path(shape(oct(81, 97)), gold), path(shape(oct(65, 81)), "#5f431b"),
            ...halo.map(([x, y]) => at(x, y, {}, brilliant(6.7))),
            // Light runs through the facets as the stone swings.
            play(1.6, 13, (t) => group(...steps.slice(0, 3).flatMap((ring, i) => ring.map((p, j) => {
              const glint = Math.max(0, Math.sin(t * 1.9 + j * 0.8 + i * 1.7)) ** 6 * calm(t, 13) * span(t, 0, 0.5);
              return path(shape([p, ring[(j + 1) % 8]!, steps[i + 1]![(j + 1) % 8]!, steps[i + 1]![j]!]), tone(Math.min(1, (i % 2 ? flip[j]! : side[j]!) + glint * 0.55)), { stroke: "#9debc8", "stroke-width": 0.45, "stroke-opacity": 0.55 });
            })))),
            path(shape(steps[3]!), k.linear([[0, "#18a878"], [0.46, "#0a6a4d"], [0.47, "#0f8260"], [1, "#043528"]], [0, 0, 1, 1])),
            path("M-32 -27L-13 -46H6L-32 6Z", "#d9ffee", { opacity: 0.5 }), path("M-32 15L18 -46H23L-32 24Z", "#d9ffee", { opacity: 0.22 }),
            path("M32 20L11 46H-4L32 1Z", "#5fe0ae", { opacity: 0.3 }),
            ...[[-46, -62], [46, -62], [46, 62], [-46, 62]].map(([x, y]) => at(x!, y!, { turn: (Math.atan2(y!, x!) * 180) / Math.PI }, rect(-5, -4, 17, 8, gold, { rx: 3.6 }), line("M-3 -2H8", "#fff6d8", 1))),
          ))),
        ], { "--y": "-160px", "--for": "1.9s" }),
        ...[[152, 132, 15], [262, 246, 11], [248, 118, 8]].map(([x, y, r], i) => at(x!, y!, {}, move("grow twinkle", 2.1 + i * 0.2, path(gleam(r!), "#ffffff")))),
        at(200, 206, {}, move("flash", 2.3, path(gleam(96), "#ffffff"))),
      ];
    },
  },

  // A year around the sun: a brass orrery with planets of stone.
  orrery: {
    height: 352,
    draw: (k) => {
      const brass = k.foil("gold");
      const [cx, cy] = [200, 178];
      const ring = (r: number, w: number) => group(
        circle(cx + 2, cy + 4, r, "none", { stroke: "#000000", "stroke-width": w, opacity: 0.35 }),
        circle(cx, cy, r, "none", { stroke: brass, "stroke-width": w }),
        circle(cx, cy, r - w / 2, "none", { stroke: "#fff3cf", "stroke-width": 0.5, opacity: 0.7 }),
      );
      const ticks = (n: number, from: number, to: number, skip = 0) => range(n).filter((i) => !skip || i % skip).map((i) => {
        const [a, b] = [around(from, (i / n) * TAU, cx, cy), around(to, (i / n) * TAU, cx, cy)];
        return `M${a.join(" ")}L${b.join(" ")}`;
      }).join("");
      const planet = (orbit: number, deg: number, r: number, color: string, start: number, extra: El[] = []) => {
        // The wheels are wound up and run down. The nearer the sun, the faster.
        const seconds = 17;
        const turns = 5.2 * (44 / orbit) ** 1.5;
        const way = (t: number) => { const [x, y] = around(orbit, (deg * Math.PI) / 180 + turns * TAU * ((1 - t / seconds) ** 2)); return { x, y }; };
        const arm = play(start, seconds, (t) => { const { x, y } = way(t); return group(line(`M0 0L${x} ${y}`, "#000000", 3, { opacity: 0.3, transform: "translate(1.5 3)" }), line(`M0 0L${x} ${y}`, brass, 2)); });
        return at(cx, cy, {}, move("show", start, [
          arm,
          ride(start, seconds, way, circle(3, 7, r, "#000000", { opacity: 0.38 }), ...extra.slice(0, 1), circle(0, 0, r, k.ball(color)), circle(0, 0, r, "none", { stroke: light(color, 0.6), "stroke-width": 0.6, opacity: 0.6 }), ...extra.slice(1)),
        ]));
      };
      return [
        k.glow(cx, cy, 190, "#d8a860", 0.24),
        k.dust(46, [6, 6, 388, 340], "#f6dfae", 11, 1.3),
        move("grow", 0.1, [
          circle(cx + 3, cy + 7, 164, "#000000", { opacity: 0.35 }),
          circle(cx, cy, 163, "#2b211c"), ring(163, 3), ring(142, 1.6),
          line(ticks(180, 144, 149, 5), "#dcb26a", 0.7), line(ticks(36, 144, 154), "#f3d794", 1.1),
          ...range(12).map((i) => { const [x, y] = around(157.4, ((i + 0.5) / 12) * TAU, cx, cy); return at(x, y, { turn: (i + 0.5) * 30 + 45 }, rect(-2.1, -2.1, 4.2, 4.2, brass)); }),
        ], { "--o": `${cx}px ${cy}px`, "--for": "1.3s" }),
        ...[44, 68, 95, 121].map((r, i) => move("grow", 0.5 + i * 0.12, ring(r, 1.5), { "--o": `${cx}px ${cy}px` })),
        planet(121, 148, 17, "#c98a5a", 1, [
          ellipse(0, 0, 29, 8, "none", { stroke: "#8f6426", "stroke-width": 4, transform: "rotate(-18)" }),
          path("M-29 0A29 8 0 0 0 29 0", "none", { stroke: brass, "stroke-width": 4, transform: "rotate(-18)" }),
          path("M-29 0A29 8 0 0 0 29 0", "none", { stroke: "#fff3cf", "stroke-width": 0.8, transform: "rotate(-18)" }),
        ]),
        planet(95, -52, 14, "#2f63b8", 1.15, [group(), path("M-8 -6C-3 -11 3 -9 4 -5C1 -2 -5 -1 -8 -6ZM1 3C6 1 10 4 7 8C3 10 -1 7 1 3Z", "#5fae7b"), circle(20, -8, 3.6, k.ball("#e9e4da"))]),
        planet(121, 32, 10, "#4fa38f", 1.3), planet(68, 72, 9, "#d9a0a0", 1.45), planet(44, 214, 6.5, "#d8d3c8", 1.6), planet(95, 196, 7, "#b4443a", 1.7),
        at(cx, cy, {}, move("grow", 0.9, [
          ...range(16).map((i) => at(0, 0, { turn: i * 22.5 }, path(i % 2 ? "M-3.4 -17L0 -29L3.4 -17Z" : "M-4.6 -17L0 -38L4.6 -17Z", brass, { stroke: "#6b4818", "stroke-width": 0.5 }))),
          circle(0, 0, 20, k.ball("#e9b34e")), circle(0, 0, 20, "none", { stroke: "#fff3cf", "stroke-width": 0.9 }),
        ])),
        at(cx, cy, {}, move("flash", 2.6, [k.glow(0, 0, 90, "#ffe2a0", 0.9), path(gleam(74), "#ffffff")])),
      ];
    },
  },

  // Two koi circle each other between the leaves of a water lily.
  koi: {
    height: 352,
    draw: (k) => {
      const pad = (x: number, y: number, r: number, turn: number, start: number) => {
        const edge = shape([[0, 0], ...range(33).map((i) => around(r * (1 + (i % 2) * 0.012), 0.22 + (i / 32) * (TAU - 0.44)))]);
        return at(x, y, { turn }, move("grow", start, [
          path(edge, "#06231f", { opacity: 0.22, transform: "translate(4 9)" }),
          path(edge, k.radial([[0, "#8dbb7f"], [0.7, "#4b8a62"], [1, "#2c6550"]])),
          line(range(13).map((i) => { const [a, b] = around(r * 0.94, 0.36 + (i / 12) * (TAU - 0.72)); return `M0 0L${a} ${b}`; }).join(""), "#c4e0ad", 0.8, { opacity: 0.6 }),
          line(edge, "#d6ecc0", 1, { opacity: 0.8 }),
        ]));
      };
      const lily = (x: number, y: number, s: number, start: number) => at(x, y, { size: s }, k.bloom([[9, 38, 0.36, "#f3b9c8"], [8, 30, 0.36, "#f8d6de"], [7, 21, 0.38, "#fdf0f1"]], start), move("grow", start + 0.8, k.stamens(6.5, "#f0bd4e")));
      const koiAt = (base: string, patches: [number, number, string][]) => (beat: number, force: number) => koi(patches, base, beat, force);
      // Head first around the pond. They push off, glide, and come to rest nose to tail.
      const swim = (start: number, lag: number, fish: (beat: number, force: number) => El, x: number, y: number, turn: number, size: number) => {
        const seconds = 21;
        return at(x, y, { turn, size }, ride(start, seconds, (t) => ({ turn: 640 * (1 - t / seconds) ** 1.5, opacity: soft(span(t, lag, lag + 1.6)) }),
          play(start, seconds, (t) => fish(t * 5.4 - Math.sin(t * 0.8), (0.35 + 0.65 * (1 - t / seconds)) * calm(t, seconds, 4)))));
      };
      // Rings of water where a fish broke the surface.
      const ripple = (x: number, y: number, start: number) => play(start, 4, (t) => group(...range(3).map((i) => circle(x, y, 4 + 62 * land(span(t, i * 0.5, i * 0.5 + 2.8)), "none", { stroke: "#ffffff", "stroke-width": 1.4, opacity: round(0.8 * span(t, i * 0.5, i * 0.5 + 0.2) * (1 - span(t, i * 0.5 + 0.6, i * 0.5 + 2.8))) }))));
      return [
        k.glow(200, 178, 230, "#ffffff", 0.6),
        ripple(150, 120, 0.8), ripple(262, 236, 1.8), ripple(210, 90, 5), ripple(120, 214, 8),
        ...[56, 92, 130, 170].map((r, i) => move("grow", 0.1 + i * 0.15, [circle(200, 178, r, "none", { stroke: "#ffffff", "stroke-width": 1.5, opacity: 0.75 - i * 0.12 }), circle(200, 180, r, "none", { stroke: "#2f6f6a", "stroke-width": 0.7, opacity: 0.3 })], { "--o": "200px 178px", "--for": "1.6s" })),
        pad(46, 58, 50, 30, 0.5), pad(362, 306, 56, 200, 0.6), pad(108, 26, 27, 100, 0.75), pad(306, 338, 29, -20, 0.8),
        swim(0.9, 0, koiAt("#fdf6ee", [[0.05, 0.3, "#d8431f"], [0.42, 0.62, "#d8431f"], [0.72, 0.93, "#c93a1a"]]), 206, 172, -8, 1.06),
        swim(0.9, 1.7, koiAt("#eda536", [[0.14, 0.36, "#24262c"], [0.5, 0.58, "#24262c"], [0.74, 0.86, "#24262c"]]), 194, 186, 172, 0.98),
        lily(58, 74, 0.94, 1.5), lily(352, 292, 1.1, 1.7),
      ];
    },
  },

  // Two swans on a still lake. Their necks meet as a heart.
  swans: {
    height: 330,
    draw: (k) => {
      const white = k.linear([[0, "#ffffff"], [0.55, "#f3eef4"], [1, "#b9aac6"]]);
      const feather = (x: number, y: number, l: number, turn: number, tone: string) => at(x, y, { turn }, path(`M0 0C${l * 0.3} ${-l * 0.2} ${l * 0.8} ${-l * 0.16} ${l} 0C${l * 0.74} ${l * 0.14} ${l * 0.3} ${l * 0.16} 0 0Z`, tone, { stroke: "#a493b5", "stroke-width": 0.6 }), line(`M${l * 0.12} 0H${l * 0.84}`, "#a493b5", 0.5, { opacity: 0.7 }));
      const neck = "M97 226C71 214 50 190 45 160C40 128 57 104 82 107C98 109 105 121 101 134L93 132C93 124 88 119 80 120C66 122 62 140 68 160C76 184 99 194 121 204Z";
      // Facing left; its breast is near the middle of the card.
      const swan = (shadow: boolean) => group(
        ...(shadow ? [path("M46 236C70 262 176 264 214 208C186 226 120 214 97 206Z", "#1d1430", { opacity: 0.18, transform: "translate(2 8)" })] : []),
        path("M56 224C52 196 84 182 116 188C150 194 176 190 206 158C214 186 200 230 164 246C126 258 66 256 56 224Z", white),
        // Neck and head look towards the other swan.
        at(180, 0, { flip: true }, at(108, 214, {}, ride(0.6, 10, (t) => ({ turn: 13 * (1 - soft(span(t, 4.6, 8.6))) - 2 * Math.sin(t * 1.4) * calm(t, 10, 5) }), at(-108, -214, {},
        path("M97 226C71 214 50 190 45 160C40 128 57 104 82 107C98 109 105 121 101 134L93 132C93 124 88 119 80 120C66 122 62 140 68 160C76 184 99 194 121 204Z", k.linear([[0, "#ffffff"], [0.6, "#f6f1f7"], [1, "#cfc3d9"]], [0, 0, 1, 0.4])),
        line(neck.replace("Z", ""), "#a493b5", 0.7, { opacity: 0.55 }),
        path("M100 118L117 142C110 143 102 140 95 133C93 124 96 119 100 118Z", "#e07b33"), path("M90 117L101 119L96 131L89 127Z", "#241a2b"), circle(91, 116.5, 1.7, "#241a2b"))))),
        ...range(7).map((i) => feather(112 + i * 6, 236 - i * 3.6, 92 - i * 5, -14 - i * 7, mix("#d9cee2", "#f7f3f8", i / 6))),
        ...range(6).map((i) => feather(100 + i * 7, 228 - i * 3.4, 66 - i * 4, -12 - i * 8, mix("#ece5f0", "#ffffff", i / 5))),
        ...range(5).map((i) => feather(92 + i * 7, 217 - i * 2.2, 40 - i * 2, -8 - i * 9, "#ffffff")),
      );
      const pair = (shadow: boolean) => [at(196, 0, { flip: true }, at(-46, 0, {}, swan(shadow))), at(204, 0, {}, at(-46, 0, {}, swan(shadow)))];
      return [
        k.glow(200, 140, 170, "#fff3e2", 0.95),
        move("rise", 0.1, [circle(200, 128, 74, k.radial([[0, "#fffdf6"], [0.8, "#fbe7cf"], [1, "#f3cfae"]])), circle(200, 128, 74, "none", { stroke: "#ffffff", "stroke-width": 1.2 })], { "--y": "50px" }),
        move("rise", 0.2, k.layer("M-6 190C50 172 88 184 130 176C180 168 240 182 288 172C330 164 366 178 406 170V340H-6Z", "#a593bd", 3)),
        move("rise", 0.3, k.layer("M-6 214C90 204 160 214 220 208C290 202 350 212 406 206V340H-6Z", k.linear([[0, "#8d7bab"], [0.35, "#6b5a90"], [1, "#3c2a55"]]), 3)),
        // The pair again, upside down on the water.
        h2o(pair(false).map((s, i) => glide(i, s))),
        ...[0, 1].map((i) => play(0.6, 9, (t) => group(...range(4).map((n) => { const p = span(t, n * 1.1, n * 1.1 + 4.4); return ellipse((i ? 270 : 130) + (i ? 1 : -1) * 170 * (1 - land(span(t, 0, 7.5))), 250, 30 + 95 * p, 5 + 10 * p, "none", { stroke: "#efe4fa", "stroke-width": 1, opacity: round(0.6 * Math.sin(Math.PI * p)) }); })))),
        ...pair(true).map((s, i) => glide(i, s)),
        ...range(15).map((i) => { const y = 252 + i * 5.4; const w = 40 + ((i * 37) % 60); const x = 200 + (((i * 71) % 180) - 90); return move("draw drift", 1.6 + i * 0.04, line(`M${x - w} ${round(y)}H${x + w}`, i % 3 ? "#cbbbe0" : "#ffe9cf", 1.1, { opacity: round(0.75 - i * 0.025) })); }),
        ...[[30, 300], [372, 310]].map(([x, y], i) => at(x!, y!, { size: i ? 0.9 : 1 }, k.bloom([[8, 34, 0.36, "#f0b7c6"], [7, 25, 0.38, "#fbe3e8"]], 1.7 + i * 0.15), move("grow", 2.4, k.stamens(5.5, "#f0bd4e")))),
        at(200, 96, {}, move("grow twinkle", 2.6, path(gleam(13), "#ffffff"))),
      ];
      // Each comes from its shore without haste.
      function glide(i: number, bird: El) {
        return ride(0.6, 12, (t) => ({ x: (i ? 170 : -170) * (1 - land(span(t, 0, 7.5))), y: Math.sin(t * 1.5 + i) * 2.2 * calm(t, 12, 4), opacity: span(t, 0, 1.2) }), bird);
      }
      function h2o(parts: El[]) {
        return at(0, 494, {}, h2(parts));
      }
      function h2(parts: El[]) {
        return { tag: "g", attrs: { transform: "scale(1 -1)", opacity: 0.2 }, children: parts };
      }
    },
  },

  // Crystal and candles, let down from the ceiling.
  chandelier: {
    height: 356,
    draw: (k) => {
      const gold = k.foil("gold");
      const drop = (s: number): El => group(
        path(`M0 0L${-4.4 * s} ${9 * s}L0 ${19 * s}Z`, "#ffffff"), path(`M0 0L${4.4 * s} ${9 * s}L0 ${19 * s}Z`, "#8fa9c2"),
        path(`M0 0L${-1.7 * s} ${8.6 * s}L0 ${19 * s}L${1.7 * s} ${8.6 * s}Z`, "#dcebf7"), line(`M0 0L${-4.4 * s} ${9 * s}L0 ${19 * s}L${4.4 * s} ${9 * s}Z`, "#ffffff", 0.5, { opacity: 0.8 }),
      );
      const bead = (x: number, y: number, r: number) => group(circle(x, y, r, "#b9cfe2"), circle(x - r * 0.25, y - r * 0.3, r * 0.5, "#ffffff"));
      const garland = (x1: number, y1: number, x2: number, y2: number, sag: number, n: number) => range(n + 1).map((i) => {
        const t = i / n;
        return bead(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t + 4 * sag * t * (1 - t), i % 4 === 2 ? 2.7 : 1.8);
      });
      const candle = (x: number, y: number, hh: number, start: number) => at(x, y, {},
        path("M-13 0H13L8 7H-8Z", gold, { stroke: "#5d4015", "stroke-width": 0.5 }), rect(-4, -hh, 8, hh, k.linear([[0, "#cbbfa5"], [0.35, "#fffdf4"], [1, "#b9a987"]], [0, 0, 1, 0])),
        ellipse(0, -hh, 4, 1.3, "#fff9e6"), line(`M0 ${-hh}V${-hh - 3}`, "#3a2a1a", 0.9), at(0, -hh - 1.5, {}, k.flame(6.5, start)));
      const tier = (y: number, spots: number[], w: number, up: number) => group(
        ...spots.map((x) => line(`M0 ${y - up}C${x * 0.35} ${y + 26} ${x * 0.95} ${y + 24} ${x} ${y}`, "#3b2810", 4.6, { transform: "translate(0 1.4)" })),
        ...spots.map((x) => line(`M0 ${y - up}C${x * 0.35} ${y + 26} ${x * 0.95} ${y + 24} ${x} ${y}`, gold, 3.4)),
        ellipse(0, y + 10, w, w * 0.1, "none", { stroke: gold, "stroke-width": 3 }),
      );
      return [
        k.glow(200, 170, 215, "#ffcf8a", 0.42),
        at(200, -8, {}, ride(0, 3.4, (t) => ({ y: -300 * (1 - land(t / 3.4)), opacity: span(t, 0, 0.6) }), pendulum(0, 2.4, 3.6, 17, ...[
          ...range(11).map((i) => ellipse(0, 6 + i * 6.4, i % 2 ? 1.2 : 2.8, 4.2, "none", { stroke: gold, "stroke-width": 1.5 })),
          path("M-15 78H15L10 86H-10Z", gold), path("M-6 86C-13 104 -13 112 -5 126H5C13 112 13 104 6 86Z", gold, { stroke: "#5d4015", "stroke-width": 0.6 }),
          path("M-8 126C-21 144 -21 166 -8 184H8C21 166 21 144 8 126Z", gold, { stroke: "#5d4015", "stroke-width": 0.6 }), circle(0, 190, 9, k.ball("#e0b65e")),
          path("M-10 198C-27 214 -23 240 0 252C23 240 27 214 10 198Z", gold, { stroke: "#5d4015", "stroke-width": 0.6 }), line("M-14 218H14M-10 206H10M-13 234H13", "#5d4015", 0.8, { opacity: 0.7 }),
          // Strings of crystal from the crown to the arms.
          ...[-1, 1].flatMap((s) => [...garland(s * 12, 84, s * 82, 140, 16, 20), ...garland(s * 8, 84, s * 44, 146, 14, 16), ...garland(s * 82, 150, s * 156, 222, 13, 21)]),
          tier(142, [-82, -44, 44, 82], 84, 6), tier(220, [-156, -108, -58, 58, 108, 156], 158, 12),
          ...[[-82, -44], [-44, 0], [0, 44], [44, 82]].flatMap(([a, b]) => garland(a!, 156, b!, 156, 14, 12)),
          ...[[-156, -108], [-108, -58], [-58, 0], [0, 58], [58, 108], [108, 156]].flatMap(([a, b]) => garland(a!, 234, b!, 234, 17, 15)),
          ...[-82, -44, 0, 44, 82].map((x) => at(x, 158, {}, drop(1))), ...[-156, -108, -58, 58, 108, 156].map((x) => at(x, 236, {}, drop(1.25))),
          ...range(9).map((i) => at((i - 4) * 9, 246 + (4 - Math.abs(i - 4)) * 5.4, {}, drop(1.3))),
          ...garland(-58, 236, 0, 262, 24, 17), ...garland(58, 236, 0, 262, 24, 17), at(0, 292, {}, drop(2.4)),
          ...[-82, -44, 44, 82].map((x, i) => candle(x, 140, 22, 4 + i * 0.22)), ...[-156, -108, -58, 58, 108, 156].map((x, i) => candle(x, 218, 26, 2.6 + i * 0.22)),
        ]))),
        // The crystals catch the light, now here, now there.
        play(4.6, 14, (t) => group(...range(16).map((i) => { const d = dice(i + 61); const [x, y] = [d(50, 350), d(150, 318)]; return at(round(x), round(y), { size: round(0.2 + 0.8 * Math.max(0, Math.sin(t * 1.7 + i * 2.1)) ** 5) }, path(gleam(9), "#ffffff", { opacity: round(Math.max(0, Math.sin(t * 1.7 + i * 2.1)) ** 5 * calm(t, 14) * span(t, 0, 1)) })); }))),
        ...[[118, 238, 9], [292, 262, 11], [200, 316, 13], [276, 158, 8]].map(([x, y, r], i) => at(x!, y!, {}, move("grow twinkle", 5 + i * 0.2, path(gleam(r!), "#ffffff")))),
      ];
    },
  },

  // Three glass balls on a fir branch, the largest painted with gold.
  bauble: {
    height: 348,
    draw: (k) => {
      const gold = k.foil("gold");
      const ball = (r: number, color: string, bands: (r: number) => El[]) => [
        circle(5, 12, r, "#3a1a12", { opacity: 0.2 }), circle(0, 0, r, k.ball(color)), ...bands(r),
        path(`M${-r * 0.66} ${-r * 0.2}C${-r * 0.62} ${-r * 0.52} ${-r * 0.38} ${-r * 0.7} ${-r * 0.14} ${-r * 0.74}C${-r * 0.2} ${-r * 0.5} ${-r * 0.4} ${-r * 0.3} ${-r * 0.66} ${-r * 0.2}Z`, "#ffffff", { opacity: 0.55 }),
        path(`M${r * 0.46} ${r * 0.74}Q${r * 0.78} ${r * 0.5} ${r * 0.86} ${r * 0.14}Q${r * 0.7} ${r * 0.46} ${r * 0.46} ${r * 0.74}Z`, "#ffffff", { opacity: 0.4 }),
        rect(-r * 0.15, -r * 1.13, r * 0.3, r * 0.19, gold, { rx: 1.5 }), line(range(5).map((i) => `M${round(-r * 0.11 + i * r * 0.055)} ${round(-r * 1.11)}V${round(-r * 0.97)}`).join(""), "#6b4818", 0.8, { opacity: 0.7 }), circle(0, -r * 1.2, r * 0.075, "none", { stroke: gold, "stroke-width": 1.8 }),
      ];
      // Bands of latitude on the ball: seen a little from above.
      const band = (r: number, y: number) => { const w = Math.sqrt(1 - y * y) * r * 0.995; return `M${round(-w)} ${round(y * r)}Q0 ${round(y * r + w * 0.26)} ${round(w)} ${round(y * r)}`; };
      const on = (r: number, y: number, a: number): [number, number, number] => { const w = Math.sqrt(1 - y * y) * r; const x = Math.sin(a) * w; return [x, y * r + w * 0.13 * (1 - (x / w) ** 2), Math.cos(a)]; };
      const ornate = (r: number) => [
        ...[-0.42, -0.36, 0.36, 0.42].map((y, i) => line(band(r, y), gold, i % 3 ? 1.3 : 3)),
        ...range(9).map((i) => { const [x, y, w] = on(r, 0, -1.28 + i * 0.32); return at(x, y, {}, path(`M0 ${-r * 0.29}L${round(r * 0.105 * w)} 0L0 ${r * 0.29}L${round(-r * 0.105 * w)} 0Z`, gold), path(`M0 ${-r * 0.17}L${round(r * 0.06 * w)} 0L0 ${r * 0.17}L${round(-r * 0.06 * w)} 0Z`, "#7d1420")); }),
        ...range(10).flatMap((i) => [-0.2, 0.2].map((lat) => { const [x, y, w] = on(r, lat, -1.44 + i * 0.32); return ellipse(x, y, 3 * w + 0.4, 3, gold); })),
        ...range(17).flatMap((i) => [-0.5, 0.5].map((lat) => { const [x, y, w] = on(r, lat, -1.36 + i * 0.17); return ellipse(x, y, 1.9 * w + 0.3, 1.9, gold); })),
        ...range(9).map((i) => { const [x, y, w] = on(r, 0.6, -1.12 + i * 0.28); return path(`M${round(x - 7 * w)} ${round(y)}Q${round(x)} ${round(y + r * 0.2)} ${round(x + 7 * w)} ${round(y)}`, "none", { stroke: gold, "stroke-width": 1.5 }); }),
        ...range(9).map((i) => { const [x, y, w] = on(r, -0.6, -1.12 + i * 0.28); return path(`M${round(x - 7 * w)} ${round(y)}Q${round(x)} ${round(y - r * 0.2)} ${round(x + 7 * w)} ${round(y)}`, "none", { stroke: gold, "stroke-width": 1.5 }); }),
      ];
      const striped = (r: number) => range(7).map((i) => line(band(r, -0.6 + i * 0.2), gold, i % 2 ? 1 : 2.2));
      const plain = (r: number) => range(26).map((i) => { const d = dice(i + 3); const [x, y, w] = on(r, d(-0.7, 0.75), d(-1.3, 1.3)); return path(gleam(3.4 + w * 2.4), "#fff6dc", { transform: `translate(${round(x)} ${round(y)})` }); });
      const bow = (s: number) => at(0, 0, { size: s }, path("M0 0C-14 -20 -40 -20 -42 -4C-43 10 -18 10 0 0ZM0 0C14 -20 40 -20 42 -4C43 10 18 10 0 0Z", k.linear([[0, "#e9cf97"], [0.5, "#b98a3c"], [1, "#7a531d"]]), { stroke: "#fbe9bd", "stroke-width": 0.8 }), path("M-3 2L-20 34L-11 31L-6 40L3 4ZM3 2L20 34L11 31L6 40L-3 4Z", "#b98a3c", { stroke: "#fbe9bd", "stroke-width": 0.7 }), rect(-6, -6, 12, 12, "#d9b064", { rx: 2.5 }));
      const hanging = (x: number, y: number, drop: number, r: number, start: number, body: El[], s: number) => at(x, y, {}, pendulum(start, s > 0.9 ? 8 : 13, 1.5 + drop / 110, 15, line(`M0 0V${drop - r * 1.2}`, gold, 1.6), at(0, drop, {}, ...body), bow(s)));
      const twigs: [number, number, number, number][] = [[-14, 20, 22, 128], [60, 26, 4, 150], [150, 34, -4, 150], [250, 34, 6, 160], [410, 14, 164, 150], [330, 22, 24, 90], [100, 22, 46, 76], [300, 26, 128, 74], [200, 24, 100, 58], [20, 14, 60, 74], [384, 14, 118, 72]];
      return [
        k.glow(200, 190, 200, "#ffffff", 0.85),
        ...twigs.map(([x, y, r, l], i) => at(x, y, { turn: r }, move("grow", 0.1 + i * 0.05, k.twig(l, i + 21, i % 2 ? "#2f6b4d" : "#3f7a58")))),
        hanging(76, 30, 122, 45, 1.8, ball(45, "#1f5a47", striped), 0.62), hanging(330, 34, 96, 41, 2.4, ball(41, "#d3a24a", plain), 0.58),
        hanging(204, 34, 200, 88, 1, ball(88, "#a3182b", ornate), 1),
        at(166, 184, {}, move("flash", 4, path(gleam(54), "#ffffff"))),
      ];
    },
  },

  // A tower of coupes. The champagne runs from the top down.
  coupes: {
    height: 372,
    draw: (k) => {
      const wine = k.linear([[0, "#fff0b8"], [0.4, "#f0bd52"], [1, "#a8701f"]]);
      const coupe = (start: number): El => group(
        ellipse(0, 1, 18, 3.6, "#000000", { opacity: 0.3 }),
        ellipse(0, 0, 17, 3.4, "#dce9e6", { opacity: 0.32 }), ellipse(0, 0, 17, 3.4, "none", { stroke: "#ffffff", "stroke-width": 0.9, opacity: 0.85 }),
        path("M-1.6 -1C-0.9 -14 -1.2 -24 -3.6 -30H3.6C1.2 -24 0.9 -14 1.6 -1Z", "#e9f4f1", { opacity: 0.75 }), circle(0, -19, 2.7, k.ball("#cfe3df")),
        path("M-37 -58C-35 -38 -20 -29 0 -29C20 -29 35 -38 37 -58Z", "#e9f4f1", { opacity: 0.22 }),
        // It fills from the stem, the bowl gets wider on the way up.
        at(0, -31, {}, ride(start, 1.9, (t) => { const p = soft(t / 1.9); return { sx: 0.12 + 0.88 * p ** 0.5, sy: p, opacity: t ? 1 : 0 }; }, at(0, 31, {},
          path("M-35 -53C-31 -38 -18 -31 0 -31C18 -31 31 -38 35 -53Z", wine), ellipse(0, -53, 35, 5.6, "#ffe9a8"), ellipse(0, -52.4, 31, 4, "#f7cf73"),
          ...range(9).map((i) => circle(-22 + i * 5.5, -39 - ((i * 7) % 11), 0.8 + (i % 3) * 0.35, "#fffbe8", { opacity: 0.9 })),
        ))),
        play(start + 1.2, 12, (t) => group(...range(6).map((i) => { const p = ((i * 0.37 + 9 - (12 - t) * (0.5 + (i % 3) * 0.12)) % 1 + 1) % 1; return circle(-17 + i * 6.8, -34 - 18 * p, 1 + p * 0.5, "#fffbe8", { opacity: round(0.9 * Math.sin(Math.PI * p) * span(t, 0, 0.6)) }); }))),
        path("M-37 -58C-35 -38 -20 -29 0 -29C20 -29 35 -38 37 -58", "none", { stroke: "#ffffff", "stroke-width": 1.1, opacity: 0.9 }),
        ellipse(0, -58, 37, 6, "none", { stroke: "#ffffff", "stroke-width": 1.1 }),
        path("M-32 -52C-30 -42 -24 -36 -16 -33C-23 -39 -27 -45 -28 -53Z", "#ffffff", { opacity: 0.75 }), line("M29 -48Q26 -41 20 -37", "#ffffff", 1.2, { opacity: 0.6 }),
      );
      const rows = range(4).flatMap((row) => range(4 - row).map((i): [number, number, number] => [200 + (i - (3 - row) / 2) * 76, 344 - row * 61, row]));
      const d = dice(41);
      return [
        k.glow(200, 170, 220, "#f0c46a", 0.34),
        ...range(34).map((i) => { const a = d(-3.3, 0.2); const l = d(120, 205); return at(200 + Math.cos(a) * l, 190 + Math.sin(a) * l * 0.9, {}, move("grow twinkle", 1.6 + i * 0.03, i % 4 ? circle(0, 0, d(0.9, 2.6), "#f3d794") : path(gleam(d(5, 10)), "#fff3cf"))); }),
        move("rise", 0, [ellipse(200, 350, 176, 13, "#000000", { opacity: 0.35 }), ellipse(200, 346, 174, 12, k.foil("gold")), ellipse(200, 344, 170, 10.5, "#1d4a45"), line("M34 341Q200 326 366 341", "#ffffff", 0.8, { opacity: 0.35 })], { "--y": "40px" }),
        ...rows.map(([x, y, row], i) => at(x, y, {}, move("from", 0.2 + i * 0.13, coupe(2.35 + (3 - row) * 0.75), { "--y": "-34px", "--for": "0.8s" }))),
        // Running over from glass to glass.
        ...rows.filter(([, , row]) => row).flatMap(([x, y, row]) => [-1, 1].map((s) => move("draw", 3.2 + (3 - row) * 0.75, line(`M${x + s * 37} ${y - 57}C${x + s * 42} ${y - 44} ${x + s * 40} ${y - 20} ${x + s * 38} ${y + 6}`, "#ffd97e", 2, { opacity: 0.9 })))),
        move("draw", 2, line("M200 -4V104", "#ffd97e", 4.4, { opacity: 0.95 }), { "--for": "0.6s" }), move("draw", 2, line("M199 -4V102", "#fff8dc", 1.2), { "--for": "0.6s" }),
        at(200, 104, {}, move("flash", 5.2, [k.glow(0, 0, 80, "#fff0b8", 0.9), path(gleam(60), "#ffffff")])),
      ];
    },
  },

  // Magnolia in a vase painted with cobalt.
  porcelain: {
    height: 404,
    draw: (k) => {
      const blue = "#24529c";
      const vase = "M172 214C174 230 170 238 156 246C112 268 104 322 134 362C144 376 150 384 152 398H248C250 384 256 376 266 362C296 322 288 268 244 246C230 238 226 230 228 214Z";
      const petal = (r: number, turn: number, color: string, s = 1) => at(0, 0, { turn, size: s }, path(`M0 0C${-r * 0.44} ${-r * 0.26} ${-r * 0.42} ${-r * 0.86} 0 ${-r}C${r * 0.42} ${-r * 0.86} ${r * 0.44} ${-r * 0.26} 0 0Z`, "#24182a", { opacity: 0.16, transform: "translate(1 2.4)" }), path(`M0 0C${-r * 0.44} ${-r * 0.26} ${-r * 0.42} ${-r * 0.86} 0 ${-r}C${r * 0.42} ${-r * 0.86} ${r * 0.44} ${-r * 0.26} 0 0Z`, k.linear([[0, "#fffafa"], [0.5, light(color, 0.5)], [1, color]]), { stroke: "#ffffff", "stroke-width": 0.8 }), line(`M0 ${-r * 0.12}Q${r * 0.05} ${-r * 0.5} 0 ${-r * 0.88}M${-r * 0.06} ${-r * 0.14}Q${-r * 0.22} ${-r * 0.5} ${-r * 0.12} ${-r * 0.8}M${r * 0.06} ${-r * 0.14}Q${r * 0.24} ${-r * 0.5} ${r * 0.12} ${-r * 0.8}`, dark(color, 0.12), 0.5, { opacity: 0.55 }));
      const magnolia = (x: number, y: number, s: number, turn: number, start: number, color = "#cf6f97") => at(x, y, { size: s, turn }, ...[-78, 78, -44, 44, -14, 16, 0].map((a, i) => move("open", start + i * 0.09, petal(i < 2 ? 40 : i < 4 ? 47 : 50, a, i > 4 ? light(color, 0.18) : color))), move("grow", start + 0.7, [path("M-9 5C-11 -4 -5 -9 0 -9C5 -9 11 -4 9 5C4 9 -4 9 -9 5Z", "#6f8f5a"), line("M-6 1Q0 -5 6 1", "#a9c08a", 0.8)]));
      const bud = (x: number, y: number, turn: number, s: number, start: number) => at(x, y, { turn, size: s }, move("grow", start, [path("M0 0C-10 -6 -9 -26 0 -36C9 -26 10 -6 0 0Z", k.linear([[0, "#fff3f5"], [1, "#c4628c"]]), { stroke: "#ffffff", "stroke-width": 0.8 }), path("M-7 -2C-8 -11 -3 -14 0 -17C3 -14 8 -11 7 -2C4 3 -4 3 -7 -2Z", "#7d8d62")]));
      const branches: [string, number][] = [["M196 226C190 180 150 160 128 118C116 94 118 66 104 40", 5], ["M202 226C208 170 226 132 224 84C223 62 232 40 246 22", 5], ["M206 226C226 190 268 176 294 140C308 120 326 112 346 104", 4.4], ["M150 152C120 150 84 156 56 136", 3], ["M226 120C250 104 268 96 286 66", 2.8], ["M136 130C152 112 164 90 162 62", 2.6]];
      const flower = (r: number) => [...range(6).map((i) => at(0, 0, { turn: i * 60 }, path(`M0 0C${-r * 0.5} ${-r * 0.3} ${-r * 0.42} ${-r} 0 ${-r}C${r * 0.42} ${-r} ${r * 0.5} ${-r * 0.3} 0 0Z`, i % 2 ? blue : mix(blue, "#ffffff", 0.24)), line(`M0 ${-r * 0.24}V${-r * 0.8}`, "#dfe9fa", 0.8))), circle(0, 0, r * 0.2, "#ffffff"), circle(0, 0, r * 0.1, blue)];
      const vine = (s: 1 | -1) => at(200, 312, { flip: s === -1 }, line("M30 6C46 26 66 22 74 4C80 -12 66 -24 56 -14C50 -7 58 0 63 -5M34 -12C40 -34 58 -42 66 -32M40 16C44 34 36 44 26 48", blue, 1.8), ...[[46, 18, 30], [72, 8, -60], [44, -30, -50], [38, 34, 100]].map(([x, y, r]) => at(x!, y!, { turn: r! }, path("M0 0C5 -6 13 -6 18 0C13 5 5 5 0 0Z", mix(blue, "#ffffff", 0.2)))));
      return [
        k.glow(200, 190, 230, "#ffffff", 0.8),
        ...branches.map(([d, w], i) => group(move("draw", 0.7 + i * 0.1, line(d, "#24182a", w, { opacity: 0.14, transform: "translate(3 6)" })), move("draw", 0.7 + i * 0.1, line(d, "#5a4238", w)), move("draw", 0.8 + i * 0.1, line(d, "#9a7b68", w * 0.28, { transform: "translate(-1 -0.6)" })))),
        ...[[118, 92, -150, 34], [222, 104, 20, 32], [262, 164, 50, 34], [96, 148, 120, 30], [166, 176, 200, 30], [306, 122, -110, 30], [250, 104, -20, 26]].map(([x, y, r, l], i) => at(x!, y!, { turn: r! }, move("grow sway", 1.1 + i * 0.07, k.leaf(l!, 8, i % 2 ? "#7a9a66" : "#5f8a5a")))),
        bud(346, 104, 58, 0.95, 1.8), bud(162, 62, 4, 0.8, 1.9), bud(286, 66, 32, 0.9, 1.9),
        magnolia(104, 48, 1, -20, 1.3), magnolia(246, 34, 1.04, 14, 1.45), magnolia(56, 138, 0.88, -62, 1.6, "#d98aa9"), magnolia(300, 142, 1.02, 40, 1.7), magnolia(150, 154, 0.86, -28, 1.8, "#d98aa9"), magnolia(226, 128, 0.94, 6, 1.9),
        move("rise", 0.1, [
          ellipse(204, 400, 92, 9, "#14233d", { opacity: 0.24 }),
          path(vase, k.linear([[0, "#aebfd6"], [0.2, "#ffffff"], [0.52, "#f7faff"], [0.84, "#c3d1e4"], [1, "#8ea3c0"]], [0, 0, 1, 0])),
          ellipse(200, 214, 28, 5.6, "#7f93b1"), ellipse(200, 214, 28, 5.6, "none", { stroke: "#ffffff", "stroke-width": 2.4 }), ellipse(200, 214, 29, 6.4, "none", { stroke: blue, "stroke-width": 1 }),
          line("M173 226Q200 234 227 226M171 232Q200 241 229 232M139 258Q200 278 261 258M133 264Q200 285 267 264M132 358Q200 378 268 358M137 365Q200 385 263 365M152 394Q200 402 248 394", blue, 1.7),
          line(range(15).map((i) => { const x = 146 + i * 7.7; const y = 245 + 13 * (1 - ((i - 7) / 7.4) ** 2); return `M${round(x)} ${round(y + 4)}q3.8 -9 7.7 0`; }).join(""), blue, 1.4),
          ...range(13).map((i) => { const x = 146 + i * 9; const y = 372 + 12 * (1 - ((i - 6) / 6.6) ** 2); return path(`M${x} ${round(y - 3)}L${x + 3.4} ${round(y + 4)}L${x} ${round(y + 11)}L${x - 3.4} ${round(y + 4)}Z`, blue); }),
          vine(1), vine(-1), at(200, 314, {}, ...flower(29)),
          path("M128 306C126 286 136 268 152 260C142 280 138 300 142 332C134 326 129 318 128 306Z", "#ffffff", { opacity: 0.75 }), line(vase, "#ffffff", 0.9, { opacity: 0.6 }),
        ], { "--y": "70px" }),
      ];
    },
  },

  // A gilded fan opens fold by fold; mountains and a red sun are painted on it.
  goldfan: {
    height: 330,
    draw: (k) => {
      const [cx, cy] = [200, 246];
      const n = 24;
      const from = -Math.PI + 0.16;
      const span0 = Math.PI - 0.32;
      const angle = (i: number) => from + (span0 * i) / n;
      const p = (r: number, i: number): Point => around(r, angle(i));
      const [inner, outer] = [84, 188];
      const fold = (i: number, r1: (j: number) => number, r2: (j: number) => number, fill: string, attrs = {}) => path(shape([p(r1(i), i), p(r1(i + 1), i + 1), p(r2(i + 1), i + 1), p(r2(i), i)]), fill, attrs);
      const all = (r1: number | ((j: number) => number), r2: number | ((j: number) => number), light1: string, dark1: string) => range(n).map((i) => fold(i, typeof r1 === "number" ? () => r1 : r1, typeof r2 === "number" ? () => r2 : r2, i % 2 ? dark1 : light1));
      const ranges = (base: number, high: number, s: number) => (j: number) => base + high * Math.max(0, 0.45 + 0.35 * Math.sin(j * 0.62 + s) + 0.25 * Math.sin(j * 1.37 + s * 2));
      const [sx, sy] = around(148, angle(16.4));
      // Opened fold by fold, then it is waved twice.
      const at0 = (...parts: El[]) => at(cx, cy, {}, ride(3, 7, (t) => ({ turn: 7 * Math.sin((t / 7) * 6 * Math.PI) * Math.sin((t / 7) * Math.PI) }), ...parts));
      /** One fold with its rib; all lie on the first until it is their turn. */
      const fan = (t: number, i: number) => {
        const open = (j: number) => from + span0 * Math.min(j / n, soft(Math.min(1, t / 3.2)) * 1.02);
        const [a, b] = [open(i), open(i + 1)];
        return group(line(`M0 0L${around(inner + 6, b).join(" ")}`, i % 2 ? "#a3242b" : "#c33a3a", 3.6), path(shape([around(inner, a), around(inner, b), around(outer, b), around(outer, a)]), i % 2 ? "#c4924a" : "#f0cf85", { stroke: "#7d121c", "stroke-width": 0.8, opacity: t ? 1 : 0 }));
      };
      return [
        k.glow(cx, 150, 220, "#d9a441", 0.3), k.dust(40, [10, 10, 380, 300], "#e9c98a", 23, 1.4),
        at0(play(0.2, 3.4, (t) => group(
          path(shape([[0, 0], ...range(n + 1).map((i) => p(outer, i))]), "#000000", { opacity: round(0.4 * soft(t / 3.4)), transform: "translate(4 12)" }),
          ...range(n).map((i) => fan(t, i)),
        ))),
        at0(move("show", 2.3, [
          ...range(n + 1).map((i) => { const [x, y] = p(inner + 6, i); return group(line(`M0 0L${x} ${y}`, "#3b0b0d", 5.2), line(`M0 0L${x} ${y}`, i % 2 ? "#a3242b" : "#c33a3a", 3.6)); }),
          ...all(inner, outer, "#f0cf85", "#c4924a"),
          ...all(inner, inner + 7, "#a81f2b", "#7d121c"), ...all(outer - 8, outer, "#a81f2b", "#7d121c"),
        ])),
        at0(move("show", 2.5, [circle(sx, sy, 23, "#c0262f"), circle(sx, sy, 23, "none", { stroke: "#f7dda0", "stroke-width": 1 })])),
        at0(move("show", 2.8, all(inner + 7, ranges(inner + 26, 48, 0.4), "#d9a86a", "#ad7a3f"))),
        at0(move("show", 3.1, all(inner + 7, ranges(inner + 14, 42, 2.6), "#3f6f66", "#2b524d"))),
        at0(move("show", 3.4, all(inner + 7, ranges(inner + 8, 26, 4.4), "#1f4642", "#143230"))),
        at0(move("draw", 3.6, line(range(n + 1).map((i) => (i ? "L" : "M") + p(ranges(inner + 14, 42, 2.6)(i), i).join(" ")).join(""), "#f7dda0", 1.1)), move("draw", 3.7, line(range(n + 1).map((i) => (i ? "L" : "M") + p(ranges(inner + 8, 26, 4.4)(i), i).join(" ")).join(""), "#f7dda0", 1))),
        // The folds and both rims once more, as sharp lines.
        at0(move("show", 2.4, [line(range(n + 1).map((i) => `M${p(inner, i).join(" ")}L${p(outer, i).join(" ")}`).join(""), "#5a3a12", 0.6, { opacity: 0.55 }), line(range(n + 1).map((i) => (i ? "L" : "M") + p(outer, i).join(" ")).join(""), "#fff0c4", 1.4), line(range(n + 1).map((i) => (i ? "L" : "M") + p(inner, i).join(" ")).join(""), "#fff0c4", 1)])),
        ...[[-58, -148, 0], [-34, -160, 8], [-76, -128, -8]].map(([x, y, r], i) => at(cx + x!, cy + y!, { turn: r!, size: 0.9 }, move("from drift", 4.4 + i * 0.3, path("M0 0C-6 -9 -15 -11 -22 -8C-14 -7 -8 -2 -4 4C-1 7 6 7 9 3L20 1L10 -1C10 -5 14 -11 20 -14C11 -14 4 -9 0 0Z", "#fffaf0", { stroke: "#7d121c", "stroke-width": 0.5 }), { "--x": "-60px", "--y": "20px" }))),
        at0(move("drop", 0.6, [circle(0, 0, 9, k.ball("#e0b65e")), circle(0, 0, 3.4, "#7d121c")])),
        at(cx, cy + 6, {}, pendulum(2.2, 24, 1.7, 12, ...[line("M0 0C-6 12 6 18 0 28", "#c33a3a", 2.4), at(0, 34, {}, circle(0, 0, 6.4, k.ball("#3f8f76"))), rect(-6, 41, 12, 5, k.foil("gold")), path("M-5 46H5L8 76H-8Z", k.linear([[0, "#d8433f"], [1, "#8e1019"]])), line(range(6).map((i) => `M${-4 + i * 1.6} 46L${round(-6.6 + i * 2.6)} 76`).join(""), "#ffb9a0", 0.6, { opacity: 0.6 })])),
      ];
    },
  },

  // A brass compass on an old map, its needle finds its way.
  compass: {
    height: 344,
    draw: (k) => {
      const brass = k.foil("gold");
      const [cx, cy] = [200, 172];
      const mark = (n: number, a: number, b: number, skip = 0) => range(n).filter((i) => !skip || i % skip).map((i) => `M${around(a, (i / n) * TAU).join(" ")}L${around(b, (i / n) * TAU).join(" ")}`).join("");
      const ray = (l: number, w: number, turn: number, one: string, two: string) => at(0, 0, { turn }, path(`M0 ${-l}L0 0L${-w} ${-w}Z`, one), path(`M0 ${-l}L0 0L${w} ${-w}Z`, two), line(`M0 ${-l}L${-w} ${-w}M0 ${-l}L${w} ${-w}`, "#5d4015", 0.6));
      const coast = (x: number, y: number, s: number, seed: number) => { const d = dice(seed); const r = range(18).map(() => d(0.72, 1.16)); return range(4).map((j) => line(shape(range(18).map((i) => around(s * r[i]! + j * 6, (i / 18) * TAU, x, y))), "#8a6a3f", j ? 0.6 : 1.4, { opacity: j ? 0.42 - j * 0.09 : 0.8 })); };
      return [
        move("show", 0, [
          line(range(9).map((i) => `M${i * 50} -4V350`).join("") + range(8).map((i) => `M-4 ${i * 50 - 6}H404`).join(""), k.linear([[0, "#8a6a3f"], [0.55, "#8a6a3f"], [0.98, "#8a6a3f", 0]]), 0.5, { opacity: 0.35 }),
          ...coast(20, 40, 58, 5), ...coast(398, 262, 64, 9), ...coast(372, 30, 34, 14), ...coast(12, 280, 40, 3),
          line("M44 292C90 246 60 190 26 150M356 268C372 214 352 150 372 84", "#a3322a", 1.6, { "stroke-dasharray": "6 6" }),
          ...[[26, 150], [372, 84]].map(([x, y]) => line(`M${x! - 5} ${y! - 5}l10 10m0 -10l-10 10`, "#a3322a", 2.2)),
        ]),
        at(cx, cy, {}, move("drop", 0.4, [
          circle(6, 16, 139, "#2a1a0c", { opacity: 0.18 }), circle(3, 7, 139, "#2a1a0c", { opacity: 0.26 }),
          rect(-12, -160, 24, 24, brass, { rx: 3, stroke: "#5d4015", "stroke-width": 0.6 }), circle(0, -163, 10, "none", { stroke: brass, "stroke-width": 5 }), circle(0, -163, 12.6, "none", { stroke: "#5d4015", "stroke-width": 0.6 }),
          circle(0, 0, 138, brass), circle(0, 0, 138, "none", { stroke: "#5d4015", "stroke-width": 0.8 }), circle(0, 0, 134.5, "none", { stroke: "#fff6d8", "stroke-width": 1, opacity: 0.8 }),
          line(mark(120, 128.5, 134), "#5d4015", 0.8, { opacity: 0.6 }), circle(0, 0, 125, "#3b2810"), circle(0, 0, 122, k.radial([[0, "#fffdf5"], [0.75, "#f7ecd3"], [1, "#d9c298"]])),
          line(mark(180, 113, 118, 5), "#4a3318", 0.6), line(mark(36, 110, 118), "#4a3318", 1.1), circle(0, 0, 118, "none", { stroke: "#4a3318", "stroke-width": 0.9 }), circle(0, 0, 91, "none", { stroke: "#4a3318", "stroke-width": 0.7 }), circle(0, 0, 88, "none", { stroke: "#b98a3c", "stroke-width": 1.6 }),
          ...["N", "O", "S", "W"].map((sign, i) => { const [x, y] = around(101, (i / 4) * TAU - TAU / 4); return { tag: "text", attrs: { x, y: y + 0.5, fill: i ? "#3b2810" : "#a3322a", "font-size": 18, "text-anchor": "middle", "dominant-baseline": "central", class: "engraved", text: sign }, children: [] }; }),
        ])),
        ...range(4).map((i) => at(cx, cy, {}, move("grow", 1 + i * 0.05, ray(58, 9, 45 + i * 90, "#d9b064", "#8f6426")))), ...range(4).map((i) => at(cx, cy, {}, move("grow", 1.2 + i * 0.05, ray(84, 13, i * 90, "#355c6b", "#173643")))),
        // It swings past north many times before it is sure.
        at(cx, cy, { turn: 24 }, ride(1.9, 12, (t) => ({ turn: 210 * Math.exp(-0.42 * t) * Math.cos(t * 2.1) * calm(t, 12, 4), opacity: span(t, 0, 0.4) }), ...[
          path("M0 -98L9 0L0 98L-9 0Z", "#1c1208", { opacity: 0.25, transform: "translate(4 6)" }),
          path("M0 -98L-9 0H0Z", "#d8433f"), path("M0 -98L9 0H0Z", "#8e1f1c"), path("M0 98L-9 0H0Z", "#f3f1ec"), path("M0 98L9 0H0Z", "#a9a294"), line("M0 -98L9 0L0 98L-9 0Z", "#3b2810", 0.6),
        ])),
        at(cx, cy, {}, move("drop", 1.6, [circle(0, 0, 9.5, brass, { stroke: "#5d4015", "stroke-width": 0.7 }), circle(0, 0, 4, k.ball("#e0b65e"))])),
        at(cx, cy, {}, move("show", 1.9, [path(`M${around(119, -2.75).join(" ")}A119 119 0 0 1 ${around(119, -1.95).join(" ")}Q-52 -78 ${around(119, -2.75).join(" ")}Z`, "#ffffff", { opacity: 0.42 })])),
      ];
    },
  },
};
