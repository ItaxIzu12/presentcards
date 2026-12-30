// What the drawings of the cards are made of: cut paper that throws a shadow,
// foil, light, leaves and blossoms. The recipients' page loads this file.

export type El = {
  tag: string;
  attrs: Record<string, string | number>;
  children: El[];
  vars?: Record<string, string>;
  /** Drawn anew for every frame on the recipients' page, see play(). */
  play?: { at: number; seconds: number; frame: (t: number) => El };
};
type Attrs = Record<string, string | number>;
type Stop = [number, string, number?];

export function h(tag: string, attrs: Attrs = {}, ...children: El[]): El {
  return { tag, attrs, children };
}
export const path = (d: string, fill: string, attrs: Attrs = {}) => h("path", { d, fill, ...attrs });
export const line = (d: string, stroke: string, width = 1, attrs: Attrs = {}) =>
  h("path", { d, fill: "none", stroke, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round", ...attrs });
export const circle = (cx: number, cy: number, r: number, fill: string, attrs: Attrs = {}) =>
  h("circle", { cx: round(cx), cy: round(cy), r: round(r), fill, ...attrs });
export const ellipse = (cx: number, cy: number, rx: number, ry: number, fill: string, attrs: Attrs = {}) =>
  h("ellipse", { cx: round(cx), cy: round(cy), rx: round(rx), ry: round(ry), fill, ...attrs });
export const rect = (x: number, y: number, width: number, height: number, fill: string, attrs: Attrs = {}) =>
  h("rect", { x: round(x), y: round(y), width: round(width), height: round(height), fill, ...attrs });
export const group = (...children: El[]) => h("g", {}, ...children);
/** One Chinese character, centred. The typeface comes from the device, see .glyph. */
export const glyph = (sign: string, x: number, y: number, size: number, fill: string) =>
  h("text", { x, y, fill, "font-size": size, "text-anchor": "middle", "dominant-baseline": "central", class: "glyph", text: sign });

/** Places a part. Its own origin becomes the point it grows, turns or hangs from. */
export function at(x: number, y: number, how: { turn?: number; size?: number; flip?: boolean }, ...children: El[]): El {
  const size = how.size ?? 1;
  return h(
    "g",
    {
      transform:
        `translate(${round(x)} ${round(y)})` +
        (how.turn ? ` rotate(${round(how.turn)})` : "") +
        (how.flip ? ` scale(${-size} ${size})` : size === 1 ? "" : ` scale(${size})`),
    },
    ...children,
  );
}

/** One pace for all drawings: one thing after the other. A tap shows all at once. */
export const PACE = 1.55;

/**
 * How a part comes in when the card opens. The names are the movements in
 * 07-opened-card.css; `start` is in seconds from the opened card. Everywhere
 * else the finished drawing stands still.
 */
export type Move =
  | "rise" // up from below, for landscapes and things that stand
  | "drop" // falls from above and settles
  | "grow" // out of its origin, for leaves and stars
  | "open" // petals and fans
  | "stand" // stretches upwards from its origin: trunks, candles, liquid
  | "hang" // swings from its origin until it is still
  | "lit" // a light goes on
  | "draw" // a line draws itself; for elements with line()
  | "burst" // a rocket opens
  | "flash" // a gleam that is gone again; the finished drawing has none
  | "from" // travels in from --x, --y, turned by --r
  | "show"; // fades in
/**
 * How it lives on for some seconds, then comes to rest where it was drawn.
 * Written behind the movement: "from float". Lights flicker and things that
 * hang keep swaying without being told.
 */
export type Life =
  | "flicker" // flames
  | "glimmer" // lamps, windows, embers of a rocket
  | "twinkle" // stars and gleams
  | "sway" // turns around its origin: leaves, reeds, lanterns
  | "bob" // up a little and down: balloons, bubbles
  | "float" // rocks like a boat
  | "drift" // clouds, water, birds
  | "beat"; // swells softly
const lives: Partial<Record<Move, Life>> = { lit: "glimmer", burst: "glimmer", hang: "sway" };
/** Seconds until a part has arrived and may start to live. */
const arrival: Partial<Record<Move, number>> = { hang: 3.4, from: 1.9, rise: 1.7 };
export function move(how: Move | `${Move} ${Life}`, start: number, child: El | El[], vars: Record<string, string> = {}): El {
  const [name, own] = how.split(" ") as [Move, Life?];
  let children = Array.isArray(child) ? child : [child];
  if (name === "draw")
    for (const c of children) c.attrs["pathLength"] = 1;
  const pace = (seconds: number) => (seconds * PACE).toFixed(2) + "s";
  const time = { "--at": pace(start), ...(vars["--for"] ? { "--for": pace(parseFloat(vars["--for"])) } : {}) };
  const life = own ?? lives[name];
  if (life) {
    const after = start + (parseFloat(vars["--for"]) || arrival[name] || 1.2);
    children = [{ tag: "g", attrs: { class: "life " + life }, children, vars: { "--at": pace(after) } }];
  }
  return { tag: "g", attrs: { class: "act " + name }, children, vars: { ...vars, ...time } };
}

/**
 * A part whose shape depends on time: `frame` gets the seconds since its start
 * and always returns the same elements with other attributes. The last frame is
 * the finished drawing, and the only one seen everywhere else. Colours made by
 * the kit must be fetched outside of `frame`. `start` counts like that of
 * move(), `seconds` are real ones.
 */
export function play(start: number, seconds: number, frame: (t: number) => El): El {
  return { ...frame(seconds), play: { at: start * PACE, seconds, frame } };
}
export type Pose = { x?: number; y?: number; turn?: number; sx?: number; sy?: number; skew?: number; opacity?: number };
/** Moves finished parts as one piece. Pivot and scale around `origin`. */
export function ride(start: number, seconds: number, pose: (t: number) => Pose, ...children: El[]): El {
  const frame = (t: number) => {
    const { x = 0, y = 0, turn = 0, sx = 1, sy = 1, skew = 0, opacity = 1 } = pose(t);
    const at0 = `translate(${round(x)} ${round(y)}) rotate(${round(turn)})`;
    return h("g", { transform: at0 + (skew ? ` skewY(${round(skew)})` : "") + ` scale(${round(sx)} ${round(sy)})`, opacity: round(opacity) });
  };
  return { ...play(start, seconds, frame), children };
}

export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const round = (n: number) => Math.round(n * 100) / 100;
/** The same "random" numbers on every visit. */
export function dice(seed: number) {
  let s = seed * 7919 + 13;
  return (min = 0, max = 1) => {
    s = (s * 48271) % 2147483647;
    return min + (s / 2147483647) * (max - min);
  };
}
/** Between two colours: 0 is the first, 1 the second. */
export function mix(a: string, b: string, t: number) {
  const part = (c: string, i: number) => parseInt(c.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(part(a, i) + (part(b, i) - part(a, i)) * t).toString(16).padStart(2, "0")).join("");
}
export const light = (c: string, t = 0.3) => mix(c, "#ffffff", t);
export const dark = (c: string, t = 0.3) => mix(c, "#140a12", t);

export const star = (r: number, points = 5, inner = 0.42) =>
  "M" +
  range(points * 2)
    .map((i) => {
      const a = (Math.PI * i) / points - Math.PI / 2;
      const l = i % 2 ? r * inner : r;
      return `${round(Math.cos(a) * l)} ${round(Math.sin(a) * l)}`;
    })
    .join("L") +
  "Z";
/** A four-pointed gleam. */
export const gleam = (r: number) => {
  const q = round(r * 0.09);
  return `M0 ${-r}Q${q} ${-q} ${r} 0Q${q} ${q} 0 ${r}Q${-q} ${q} ${-r} 0Q${-q} ${-q} 0 ${-r}Z`;
};
/** Hills, clouds of mist, water: points joined softly and closed at the bottom. */
export function ridge(points: [number, number][], bottom: number) {
  let d = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const m = round((x0 + x1) / 2);
    d += `C${m} ${y0} ${m} ${y1} ${x1} ${y1}`;
  }
  return `${d}V${bottom}H${points[0][0]}Z`;
}
export function waves(y: number, height: number, length: number, shift: number, bottom: number) {
  let d = `M${-shift} ${y}`;
  for (let x = -shift; x < 410; x += length) d += `q${length / 4} ${-height} ${length / 2} 0t${length / 2} 0`;
  return `${d}V${bottom}H${-shift}Z`;
}
/** A cloud cut from paper: bumps on a flat base, `w` wide. */
export function cloud(w: number) {
  const u = w / 10;
  return `M0 0C${-u} 0 ${-u} ${-2 * u} ${u} ${-2 * u}C${u} ${-3.6 * u} ${3 * u} ${-4 * u} ${3.6 * u} ${-3 * u}C${4.4 * u} ${-4.8 * u} ${7.2 * u} ${-4.4 * u} ${7.2 * u} ${-2.6 * u}C${8.6 * u} ${-3.2 * u} ${9.6 * u} ${-2 * u} ${9.2 * u} ${-1.2 * u}C${10.6 * u} ${-1.2 * u} ${10.6 * u} 0 ${9.6 * u} 0Z`;
}

/** Collects the gradients of one drawing. Names start with @ until it is rendered. */
export class Kit {
  defs = new Map<string, El>();

  private add(name: string, make: () => El) {
    if (!this.defs.has(name)) this.defs.set(name, make());
    return "@" + name;
  }
  private stops(stops: Stop[]) {
    return stops.map(([offset, color, opacity = 1]) =>
      h("stop", { offset, "stop-color": color, "stop-opacity": opacity }),
    );
  }
  /** Straight gradient; the four numbers are its line within the shape, 0 to 1. */
  linear(stops: Stop[], [x1, y1, x2, y2]: number[] = [0, 0, 0, 1]) {
    return this.add("l" + key(stops, x1, y1, x2, y2), () =>
      h("linearGradient", { x1, y1, x2, y2 }, ...this.stops(stops)),
    );
  }
  radial(stops: Stop[], cx = 0.5, cy = 0.5, r = 0.5) {
    return this.add("r" + key(stops, cx, cy, r), () => h("radialGradient", { cx, cy, r }, ...this.stops(stops)));
  }
  /** Metal foil: bands of light that run across the whole drawing. */
  foil(tone: "gold" | "rose" | "silver" = "gold", height = 320) {
    const [deep, mid, bright, white] = {
      gold: ["#8f6426", "#cf9f4c", "#f3d794", "#fff6d8"],
      rose: ["#8d4a38", "#cc8168", "#f2bfa6", "#fff0e6"],
      silver: ["#66707c", "#a3aeba", "#dce3ea", "#ffffff"],
    }[tone];
    return this.add("foil" + tone + height, () =>
      h(
        "linearGradient",
        { gradientUnits: "userSpaceOnUse", x1: 0, y1: 0, x2: 330, y2: height },
        ...this.stops([
          [0, mid],
          [0.12, bright],
          [0.2, white],
          [0.3, bright],
          [0.42, deep],
          [0.54, mid],
          [0.66, white],
          [0.74, bright],
          [0.88, deep],
          [1, mid],
        ]),
      ),
    );
  }
  /** A round body lit from the upper left. */
  ball(color: string) {
    return this.radial(
      [
        [0, light(color, 0.78)],
        [0.22, light(color, 0.28)],
        [0.62, color],
        [1, dark(color, 0.48)],
      ],
      0.36,
      0.3,
      0.72,
    );
  }
  /** Light around a flame or a lamp. */
  glow(x: number, y: number, r: number, color: string, strength = 0.55) {
    const fill = this.radial([
      [0, color, strength],
      [0.4, color, strength * 0.35],
      [1, color, 0],
    ]);
    return circle(x, y, r, fill);
  }
  /** The cut edge of a sheet: light from above, shade underneath. */
  cut(edge = 0.34) {
    return this.linear([[0, "#ffffff", Math.min(1, edge * 2.2)], [0.45, "#ffffff", edge * 0.5], [0.7, "#0d0610", 0.06], [1, "#0d0610", 0.3]]);
  }
  /** A sheet of cut paper: shadow below, light along its upper edge. */
  sheet(d: string, fill: string, lift = 4, edge = 0.34) {
    return group(
      path(d, "#0d0610", { opacity: 0.07, transform: `translate(0 ${round(lift * 1.5)})` }),
      path(d, "#0d0610", { opacity: 0.24, transform: `translate(0 ${round(lift * 0.5)})` }),
      path(d, fill),
      line(d, this.cut(edge), 1),
    );
  }
  /** The same for land and water, whose shadow falls upwards on the sheet behind. */
  layer(d: string, fill: string, lift = 4, edge = 0.3) {
    return group(
      path(d, "#0d0610", { opacity: 0.05, transform: `translate(0 ${round(-lift * 1.4)})` }),
      path(d, "#0d0610", { opacity: 0.18, transform: `translate(0 ${round(-lift * 0.5)})` }),
      path(d, fill),
      line(d, "#ffffff", 1, { "stroke-opacity": Math.min(1, edge * 1.5) }),
    );
  }
  /** The sheet with the words on it, laid over the lower edge of a drawing. It
   *  goes on far below, the card clips it. */
  hem(height: number, lift = 5) {
    const y = height - 16;
    return this.layer(ridge([[-10, y + 5], [110, y - 5], [240, y + 6], [410, y - 4]], height + 2400), "var(--card)", lift, 0.22);
  }
  /** Night or evening sky across the drawing. */
  sky(height: number, stops: Stop[]) {
    return rect(-2, -2, 404, height + 4, this.linear(stops));
  }
  dust(n: number, [x, y, w, hh]: number[], color: string, seed = 1, max = 1.5) {
    const r = dice(seed);
    return group(
      ...range(n).map(() =>
        circle(r(x, x + w), r(y, y + hh), r(0.4, max), color, { opacity: round(r(0.35, 1)) }),
      ),
    );
  }

  /** A leaf folded along its middle, from the origin to the right. */
  leaf(length: number, width: number, color: string) {
    const l = length;
    const w = width;
    return group(
      path(`M0 0C${l * 0.25} ${-w} ${l * 0.7} ${-w * 0.9} ${l} 0C${l * 0.7} ${w * 0.9} ${l * 0.25} ${w} 0 0Z`, "#0d0610", {
        opacity: 0.16,
        transform: "translate(1 2.4)",
      }),
      path(
        `M0 0C${l * 0.25} ${-w} ${l * 0.7} ${-w * 0.9} ${l} 0Q${l * 0.5} ${-w * 0.12} 0 0Z`,
        this.linear([[0, light(color, 0.32)], [1, color]]),
      ),
      path(
        `M0 0C${l * 0.25} ${w} ${l * 0.7} ${w * 0.9} ${l} 0Q${l * 0.5} ${-w * 0.12} 0 0Z`,
        this.linear([[0, dark(color, 0.12)], [1, dark(color, 0.3)]]),
      ),
      line(
        range(4)
          .map((i) => {
            const x = l * (0.24 + i * 0.16);
            return `M${round(x)} 0L${round(x + l * 0.12)} ${round(-w * 0.42)}M${round(x)} 0L${round(x + l * 0.12)} ${round(w * 0.42)}`;
          })
          .join(""),
        light(color, 0.45),
        0.5,
        { opacity: 0.45 },
      ),
    );
  }
  /** Round eucalyptus leaf. */
  coin(r: number, color: string) {
    return group(
      circle(r + 1, 2, r, "#0d0610", { opacity: 0.14 }),
      circle(r, 0, r, this.linear([[0, light(color, 0.36)], [1, dark(color, 0.12)]], [0, 0, 1, 1])),
      line(`M0 0L${round(r * 1.7)} 0`, light(color, 0.5), 0.6, { opacity: 0.6 }),
    );
  }
  private petal(r: number, wide: number) {
    const w = r * wide;
    return `M0 0C${-w} ${-r * 0.25} ${-w * 1.05} ${-r * 0.95} ${-w * 0.3} ${-r}Q0 ${-r * 0.9} ${w * 0.3} ${-r}C${w * 1.05} ${-r * 0.95} ${w} ${-r * 0.25} 0 0Z`;
  }
  /**
   * A blossom of several rings of petals, opening from the outside in.
   * rings: petals, radius, width of a petal, colour.
   */
  bloom(rings: [number, number, number, string][], start: number, turn = 0) {
    return group(
      move("show", start + 0.6, ellipse(0, rings[0][1] * 0.12, rings[0][1] * 0.95, rings[0][1] * 0.9, "#0d0610", { opacity: 0.13 })),
      ...rings.flatMap(([n, r, wide, color], ring) =>
        range(n).map((i) =>
          at(
            0,
            0,
            { turn: turn + (i * 360) / n + ring * 23 },
            move("open", start + ring * 0.2 + (i / n) * 0.3, [
              path(this.petal(r, wide), "#0d0610", { opacity: 0.2, transform: "translate(0 1.2)" }),
              path(
                this.petal(r, wide),
                this.linear([[0, light(color, 0.5)], [0.4, color], [1, dark(color, 0.46)]]),
                { stroke: light(color, 0.72), "stroke-width": 0.8 },
              ),
              line(`M0 ${round(-r * 0.2)}Q${round(r * wide * 0.12)} ${round(-r * 0.5)} 0 ${round(-r * 0.82)}M${round(-r * wide * 0.1)} ${round(-r * 0.24)}Q${round(-r * wide * 0.36)} ${round(-r * 0.52)} ${round(-r * wide * 0.34)} ${round(-r * 0.78)}M${round(r * wide * 0.1)} ${round(-r * 0.24)}Q${round(r * wide * 0.4)} ${round(-r * 0.52)} ${round(r * wide * 0.36)} ${round(-r * 0.78)}`, dark(color, 0.3), 0.5, { opacity: 0.28 }),
            ]),
          ),
        ),
      ),
    );
  }
  /** The middle of an open flower. */
  stamens(r: number, color = "#e9b955") {
    const d = dice(Math.round(r * 10));
    return group(
      circle(0, 0, r, this.ball(dark(color, 0.25))),
      ...range(Math.round(r * 2.4)).map(() => {
        const a = d(0, 6.28);
        const l = d(0.2, 1.05) * r;
        return circle(Math.cos(a) * l, Math.sin(a) * l, 1.1, d() > 0.5 ? light(color, 0.45) : color);
      }),
    );
  }
  /** A rose seen from the front: petals wound around each other. */
  rose(r: number, color: string, start: number) {
    const turns = [
      [0, 1, 0.98], [72, 1, 0.98], [144, 1, 0.98], [216, 1, 0.98], [288, 1, 0.98],
      [30, 0.78, 0.8], [120, 0.78, 0.8], [210, 0.78, 0.8], [300, 0.78, 0.8],
      [80, 0.56, 0.62], [200, 0.56, 0.62], [320, 0.56, 0.62],
      [20, 0.36, 0.42], [190, 0.34, 0.4],
    ];
    return group(
      move("show", start + 0.7, circle(0, r * 0.12, r, "#0d0610", { opacity: 0.14 })),
      ...turns.map(([turn, size, tone], i) => {
        const s = r * size;
        const c = mix(dark(color, 0.45), color, tone);
        const d = `M${-s * 0.72} ${-s * 0.1}C${-s * 0.8} ${-s * 0.85} ${-s * 0.2} ${-s * 1.08} ${s * 0.1} ${-s}C${s * 0.7} ${-s * 0.95} ${s * 0.9} ${-s * 0.4} ${s * 0.66} ${s * 0.05}C${s * 0.3} ${s * 0.34} ${-s * 0.4} ${s * 0.3} ${-s * 0.72} ${-s * 0.1}Z`;
        return at(
          0,
          0,
          { turn },
          move("open", start + i * 0.07, [
            path(d, "#0d0610", { opacity: 0.24, transform: `translate(0 ${round(r * 0.045)})` }),
            path(d, this.linear([[0, light(c, 0.4)], [0.3, c], [1, dark(c, 0.46)]]), {
              stroke: light(c, 0.58),
              "stroke-width": 0.8,
            }),
          ]),
        );
      }),
      line(`M${-r * 0.12} ${-r * 0.02}A${r * 0.13} ${r * 0.13} 0 1 1 ${r * 0.1} ${r * 0.08}`, dark(color, 0.55), 1.2),
    );
  }
  /** Fir twig from the origin to the right: two rows of needles per side. */
  twig(length: number, seed: number, color = "#3f7a58") {
    const d = dice(seed);
    const rows = [dark(color, 0.35), color, light(color, 0.22)].map((c, row) =>
      line(
        range(Math.round(length / 2.6))
          .map((i) => {
            const x = 3 + (i * (length - 4)) / (length / 2.6);
            const l = (15 - (x / length) * 8) * d(0.75, 1.1) * (1 - row * 0.12);
            const lean = 0.55 + row * 0.1;
            return [1, -1].map((s) => `M${round(x)} ${row - 1}l${round(l * lean)} ${round(s * l * 0.8)}`).join("");
          })
          .join("") + `M${length - 6} 0L${length + 6} 0`,
        c,
        1.35,
      ),
    );
    return group(line(`M0 1.5H${length}`, "#5d4030", 2.6), ...rows);
  }
  /** Snow-covered fir in the distance, standing on its origin. */
  pine(height: number, color: string, snow = "") {
    const u = height / 10;
    const tier = (y: number, w: number, t: number) =>
      `M0 ${-y * u - t * u}Q${w * 0.35 * u} ${-y * u - u} ${w * u} ${-y * u}Q${w * 0.5 * u} ${-y * u + 0.45 * u} 0 ${-y * u + 0.2 * u}Q${-w * 0.5 * u} ${-y * u + 0.45 * u} ${-w * u} ${-y * u}Q${-w * 0.35 * u} ${-y * u - u} 0 ${-y * u - t * u}Z`;
    const tiers: [number, number, number][] = [[1, 3.1, 3.4], [3, 2.5, 3.2], [5, 1.9, 3], [6.8, 1.25, 3]];
    return group(
      rect(-0.35 * u, -1.2 * u, 0.7 * u, 1.3 * u, dark(color, 0.5)),
      ...tiers.flatMap(([y, w, t], i) => [
        path(tier(y, w, t), "#0d0610", { opacity: 0.16, transform: `translate(0 ${round(u * 0.28)})` }),
        path(tier(y, w, t), this.linear([[0, light(color, 0.1 + i * 0.05)], [1, dark(color, 0.22)]], [0, 0, 1, 1])),
        ...(snow
          ? [path(`M0 ${-y * u - t * u}Q${-w * 0.3 * u} ${-y * u - 1.1 * u} ${-w * 0.86 * u} ${-y * u - 0.12 * u}Q${-w * 0.3 * u} ${-y * u - 0.9 * u} 0 ${-y * u - 1.6 * u}Q${w * 0.1 * u} ${-y * u - 1.6 * u} 0 ${-y * u - t * u}Z`, snow, { opacity: 0.92 })]
          : []),
      ]),
    );
  }
  /** A burning flame standing on its origin. */
  flame(size: number, start: number) {
    const s = size;
    return move("lit flicker", start, [
      this.glow(0, -s * 0.8, s * 4.6, "#ffb648", 0.5),
      path(
        `M0 0C${-s * 0.62} ${-s * 0.35} ${-s * 0.42} ${-s * 1.1} 0 ${-s * 2}C${s * 0.42} ${-s * 1.1} ${s * 0.62} ${-s * 0.35} 0 0Z`,
        this.linear([[0, "#ffd87a"], [0.55, "#ffab3d"], [1, "#e8652a"]]),
      ),
      path(`M0 ${-s * 0.1}C${-s * 0.3} ${-s * 0.4} ${-s * 0.2} ${-s * 0.8} 0 ${-s * 1.2}C${s * 0.2} ${-s * 0.8} ${s * 0.3} ${-s * 0.4} 0 ${-s * 0.1}Z`, "#fff6d2"),
    ]);
  }
}

/** A short name for a gradient, so equal ones are defined once. */
function key(stops: Stop[], ...line: number[]) {
  return [...stops.flat(), ...line].join("_").replace(/[^\w]/g, "");
}

/** One drawing: how high it is on a card 400 wide, and its parts from back to front.
 *  "sign" is the character of the Chinese year, for the one that shows it. */
export type Drawing = { height: number; width?: number; draw: (k: Kit, sign?: string) => El[] };
