// Valentine's Day and Chinese New Year.
import {
  at, circle, dark, dice, type Drawing, ellipse, gleam, glyph, group, light, line, mix, move, path, play, range, rect, ride, ridge, round,
} from "./kit";
import { along, calm, falling, pendulum, soft, span } from "./motion";

/** Plum blossom: five round petals and long stamens. */
const plum = (r: number, color: string, start: number, turn = 0) =>
  at(0, 0, { turn },
    move("open", start, range(5).map((i) => at(0, 0, { turn: i * 72 }, circle(0, -r * 0.62, r * 0.5, dark(color, 0.22)), circle(0, -r * 0.6, r * 0.47, color), ellipse(-r * 0.12, -r * 0.74, r * 0.2, r * 0.13, light(color, 0.45), { opacity: 0.7 })))),
    move("grow", start + 0.5, [
      line(range(9).map((i) => { const a = (i / 9) * 6.283; return `M0 0L${round(Math.cos(a) * r * 0.56)} ${round(Math.sin(a) * r * 0.56)}`; }).join(""), "#f7d58a", 0.8),
      ...range(9).map((i) => { const a = (i / 9) * 6.283; return circle(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.055 + 0.4, "#f7d58a"); }),
      circle(0, 0, r * 0.13, "#a33b2c"),
    ]));

export const world: Record<string, Drawing> = {
  // One thread runs through the cloth and becomes a heart. The needle still hangs on it.
  redthread: {
    height: 356,
    draw: (k) => {
      const heart = "M200 272C150 236 92 196 98 142C103 98 160 88 200 138C240 88 297 98 302 142C308 196 250 236 200 272";
      const thread = "M-10 330C60 352 120 300 200 272" + heart.slice(8) + "C176 292 214 318 262 306C316 292 330 250 344 214";
      // The needle leads, the thread follows it, with a breath at the tip of the heart.
      const route = along([-10, 330], [[60, 352, 120, 300, 200, 272], [150, 236, 92, 196, 98, 142], [103, 98, 160, 88, 200, 138], [240, 88, 297, 98, 302, 142], [308, 196, 250, 236, 200, 272], [176, 292, 214, 318, 262, 306], [316, 292, 330, 250, 344, 214]]);
      const sewing = 8.5;
      const done = (t: number) => { const p = t / sewing; return p - (0.8 / (8 * Math.PI)) * Math.sin(p * 8 * Math.PI); };
      const pull = (d: string, color: string, width: number, attrs = {}) => play(0.7, sewing, (t) => line(d, color, width, { ...attrs, pathLength: 1, "stroke-dasharray": "1 1.1", "stroke-dashoffset": Math.round((1 - done(t)) * 10000) / 10000, "stroke-opacity": t ? 1 : 0 }));
      const yarn = (d: string) => [
        pull(d, "#3a1216", 6, { opacity: 0.2, transform: "translate(1.5 5)" }), pull(d, "#a81f2b", 5.4), pull(d, "#d8525a", 1.5, { transform: "translate(-0.8 -1)", opacity: 0.8 }),
      ];
      const weave = dice(7);
      return [
        move("show", 0, group(
          circle(203, 190, 158, "#3a1f16", { opacity: 0.16 }),
          circle(200, 180, 146, k.radial([[0, "#fffaf1"], [0.8, "#f6eadb"], [1, "#e2cdb6"]])),
          line(range(47).map((i) => { const x = 60 + i * 6.1; const h = Math.sqrt(Math.max(0, 142 ** 2 - (x - 200) ** 2)); return `M${round(x)} ${round(180 - h)}V${round(180 + h)}M${round(200 - h)} ${round(x - 20)}H${round(200 + h)}`; }).join(""), "#c9ad93", 0.6, { opacity: 0.42 }),
          ...range(26).map(() => { const a = weave(0, 6.28); const l = weave(20, 136); return circle(200 + Math.cos(a) * l, 180 + Math.sin(a) * l, weave(0.6, 1.4), "#b99a7e", { opacity: 0.35 }); }),
        )),
        // The hoop, its screw at the top.
        move("grow", 0.1, group(
          circle(200, 180, 150, "none", { stroke: k.linear([[0, "#e9bd85"], [0.45, "#b97f46"], [1, "#7c4c27"]], [0, 0, 1, 1]), "stroke-width": 13 }),
          circle(200, 180, 156, "none", { stroke: "#ffe6c2", "stroke-width": 1.2, opacity: 0.8 }), circle(200, 180, 143.500, "none", { stroke: "#5d3517", "stroke-width": 1.2, opacity: 0.5 }),
          circle(200, 180, 150, "none", { stroke: "#8a5529", "stroke-width": 0.8, opacity: 0.5 }),
        ), { "--o": "200px 180px" }),
        at(200, 27, {}, move("drop", 0.5, [rect(-17, -7, 34, 14, k.foil("gold"), { rx: 3 }), rect(-5, -14, 10, 28, k.linear([[0, "#f3d794"], [1, "#8f6426"]]), { rx: 2 }), line("M-3 -9H3M-3 -4H3M-3 1H3M-3 6H3", "#7a531d", 0.9)])),
        ...yarn(thread),
        // Small stitches around it, as if someone had taken their time.
        ...range(30).map((i) => { const a = (i / 30) * 6.283; return at(200 + Math.cos(a) * 126, 180 + Math.sin(a) * 126, { turn: (a * 180) / Math.PI + 90 }, move("grow", 5.8 + i * 0.05, line("M-5 0H5", i % 3 ? "#c8737a" : "#a81f2b", 2))); }),
        ride(0.7, sewing + 3, (t) => { const [x, y, a] = route(done(Math.min(t, sewing))); const end = soft(span(t, sewing - 1, sewing)); const from = a + ((((24 - a) % 360) + 540) % 360 - 180) * end; return { x: 344 * end + x * (1 - end), y: 214 * end + y * (1 - end), turn: (t > sewing ? 24 + 5 * Math.sin((t - sewing) * 4) * calm(t, sewing + 3, 3) : from), opacity: span(t, 0, 0.3) }; }, ...[
          path("M-3.600 10Q-4.200 -40 0 -104Q4.200 -40 3.600 10Q3 22 0 24Q-3 22 -3.600 10Z", "#1f1014", { opacity: 0.22, transform: "translate(5 5)" }),
          path("M-3.600 10Q-4.200 -40 0 -104Q4.200 -40 3.600 10Q3 22 0 24Q-3 22 -3.600 10Z", k.linear([[0, "#8d99a5"], [0.45, "#ffffff"], [1, "#66707c"]], [0, 0, 1, 0])),
          ellipse(0, 7, 1.3, 8, "#5a2026"), line("M-14 0Q-6 -2 0 4", "#a81f2b", 4),
        ]),
      ];
    },
  },

  // Two people in two houses, both still awake. A paper plane is on its way.
  twowindows: {
    height: 380,
    draw: (k) => {
      const d = dice(23);
      const house = (x: number, y: number, w: number, tone: string, cols: number, rows: number, lit: [number, number], start: number) => {
        const cell = w / cols;
        return at(x, 0, {}, move("rise", start, [
          rect(6, y + 8, w, 400, "#070a18", { opacity: 0.35 }),
          rect(0, y, w, 400, k.linear([[0, light(tone, 0.12)], [1, dark(tone, 0.3)]])), rect(-4, y - 7, w + 8, 9, light(tone, 0.2)), line(`M-4 ${y - 7}H${w + 4}`, "#ffffff", 0.8, { opacity: 0.35 }),
          rect(w * 0.2, y - 30, 13, 24, dark(tone, 0.2)), line(`M${w * 0.72} ${y - 7}V${y - 44}M${w * 0.72 - 9} ${y - 38}H${w * 0.72 + 9}M${w * 0.72 - 6} ${y - 31}H${w * 0.72 + 6}`, light(tone, 0.25), 1.3),
          ...range(rows).flatMap((r) => range(cols).filter((c) => c !== lit[0] || r !== lit[1]).map((c) => group(
            rect(c * cell + cell * 0.24, y + 18 + r * 44, cell * 0.52, 26, mix(tone, "#0a0d1e", 0.55), { rx: 1 }), line(`M${round(c * cell + cell * 0.24)} ${y + 44 + r * 44}h${round(cell * 0.52)}`, light(tone, 0.22), 1.4)))),
        ]));
      };
      const window = (x: number, y: number, start: number, plant: boolean) => at(x, y, {}, move("lit", start, [
        k.glow(0, 0, 92, "#ffc26a", 0.5), rect(-17, -20, 34, 40, "#fff0c2", { rx: 1.5 }), rect(-17, -20, 34, 40, k.linear([[0, "#ffe7a6"], [1, "#ffb75a"]]), { rx: 1.5 }),
        path("M-17 -20H-7Q-9 2 -17 8ZM17 -20H7Q9 2 17 8Z", "#f28d5b", { opacity: 0.75 }),
        ...(plant
          ? [path("M-6 19V11H4V19Z", "#8c3b34"), line("M-1 11C-2 3 -8 2 -9 -3M-1 11C0 2 5 3 6 -4M-1 11V-6", "#3d5b45", 1.7)]
          : [path("M-7 19V9H4V19ZM4 11q5 0 5 3t-5 3", "#5a3a5e"), line("M-4 6q-2 -3 0 -6t0 -6M1 6q-2 -3 0 -6", "#ffffff", 1, { opacity: 0.7 })]),
        line("M0 -20V20M-17 -2H17", "#6b3f2c", 1.6), rect(-17, -20, 34, 40, "none", { stroke: "#6b3f2c", "stroke-width": 2.4, rx: 1.5 }), rect(-21, 20, 42, 4, "#f3d3a6"),
      ]));
      return [
        k.sky(380, [[0, "#1c2142", 0], [0.4, "#2b2c5c"], [0.72, "#5b3f70"], [1, "#9a5a72"]]),
        k.dust(46, [0, 60, 400, 150], "#fff1df", 11, 1.3),
        at(206, 116, {}, move("rise", 0.2, [k.glow(0, 0, 120, "#ffe9c9", 0.42), circle(0, 0, 30, k.radial([[0, "#fffdf4"], [0.7, "#fbe6c0"], [1, "#e9c48f"]], 0.4, 0.35, 0.75)), circle(-8, -6, 5, "#e2c193", { opacity: 0.45 }), circle(9, 7, 7, "#e2c193", { opacity: 0.4 }), circle(4, -13, 3, "#e2c193", { opacity: 0.4 })], { "--y": "70px", "--for": "2.6s" })),
        // Everything that lies between them.
        move("rise", 0.15, path("M-10 384V262H18V246H40V262H62V230H84V254H104V268H128V240H140V226H156V240H168V262H190V250H214V236H232V256H250V242H268V222H288V250H306V262H330V238H352V258H376V246H410V384Z", "#3a305f")),
        move("show", 0.8, group(...range(38).map(() => rect(d(100, 296), d(266, 330), 2.4, 3.2, d() > 0.4 ? "#ffd28a" : "#f6a97c", { opacity: round(d(0.35, 0.9)) })))),
        move("rise", 0.3, k.layer(ridge([[-10, 334], [90, 322], [200, 334], [310, 322], [410, 336]], 384), k.linear([[0, "#2a2550"], [1, "#171a36"]]), 3, 0.12)),
        house(-14, 168, 116, "#33305f", 3, 5, [1, 1], 0.35), house(306, 206, 112, "#2d3158", 3, 4, [1, 1], 0.45),
        window(44, 246, 1.6, true), window(362, 284, 2.6, false),
        move("show", 7, line("M66 232C120 126 250 118 292 204", "#ffe9c9", 1.4, { "stroke-dasharray": "2 8", opacity: 0.75 })),
        // From the left window to the right one, on a rising and falling wind.
        ride(3.4, 13, (t) => {
          const p = soft(Math.min(1, t / 9.5));
          const q = 1 - p;
          const [x, y] = [q ** 3 * 66 + 3 * q * q * p * 120 + 3 * q * p * p * 250 + p ** 3 * 292, q ** 3 * 232 + 3 * q * q * p * 126 + 3 * q * p * p * 118 + p ** 3 * 204];
          const [vx, vy] = [q * q * 54 + 2 * q * p * 130 + p * p * 42, q * q * -106 + 2 * q * p * -8 + p * p * 86];
          const air = Math.sin(t * 1.7) * calm(t, 13, 5) * span(t, 0, 1);
          return { x, y: y + air * 5, turn: (Math.atan2(vy, vx) * 180) / Math.PI * (1 - soft(span(t, 8.5, 9.5))) + 40 * soft(span(t, 8.5, 9.5)) + air * 5, opacity: span(t, 0, 0.6) };
        }, ...[path("M-24 -9L16 0L-24 9L-16 0Z", "#0a0d1e", { opacity: 0.3, transform: "translate(3 6)" }), path("M-24 -11L18 0L-14 1Z", "#ffffff"), path("M-14 1L18 0L-22 11Z", "#d9c9d6"), path("M-14 1L18 0L-15 8Z", "#a992b0")]),
      ];
    },
  },

  // A bunch of tulips wrapped in brown paper, brought along rather than sent.
  tulips: {
    height: 400,
    draw: (k) => {
      const tulip = (x: number, y: number, turn: number, s: number, c: string, start: number) => at(x, y, { turn, size: s },
        move("grow sway", start, [
          path("M0 4C-24 2 -30 -26 -20 -58C-12 -50 -6 -50 0 -62C6 -50 12 -50 20 -58C30 -26 24 2 0 4Z", "#2a1016", { opacity: 0.16, transform: "translate(3 6)" }),
          path("M-4 2C-24 -2 -30 -28 -20 -58C-8 -44 0 -26 -4 2ZM4 2C24 -2 30 -28 20 -58C8 -44 0 -26 4 2Z", k.linear([[0, light(c, 0.12)], [1, dark(c, 0.24)]])),
          path("M0 4C-20 -4 -18 -40 0 -62C18 -40 20 -4 0 4Z", k.linear([[0, light(c, 0.42)], [0.5, c], [1, dark(c, 0.16)]])),
          line("M0 -56C-3 -36 -3 -16 0 0M-7 -40C-9 -26 -7 -10 -3 0M7 -40C9 -26 7 -10 3 0", light(c, 0.5), 0.8, { opacity: 0.55 }),
        ]));
      const leaf = (x: number, y: number, turn: number, s: number, start: number, c: string) => at(x, y, { turn, size: s }, move("grow", start, [
        path("M0 0C-16 -40 -14 -96 6 -138C16 -96 18 -40 0 0Z", "#17261c", { opacity: 0.18, transform: "translate(3 5)" }), path("M0 0C-16 -40 -14 -96 6 -138C16 -96 18 -40 0 0Z", k.linear([[0, light(c, 0.24)], [1, dark(c, 0.2)]], [0, 0, 1, 1])), line("M0 -4C-2 -50 0 -96 6 -130M-5 -20C-9 -56 -6 -92 3 -120M6 -20C10 -56 9 -92 7 -120", light(c, 0.4), 0.8, { opacity: 0.5 }),
      ]));
      const stems: [number, number, number, number, string][] = [
        [112, 156, -24, 1, "#d2566a"], [152, 112, -12, 1.12, "#f0a99a"], [200, 92, 0, 1.2, "#a92c45"], [250, 114, 13, 1.1, "#f3d9c4"], [290, 158, 25, 1, "#d2566a"],
        [138, 190, -14, 1.02, "#f3d9c4"], [176, 164, -5, 1.12, "#d2566a"], [226, 164, 6, 1.12, "#f0a99a"], [264, 194, 15, 1.02, "#a92c45"], [200, 206, 0, 1.06, "#f3d9c4"],
      ];
      return [
        k.glow(200, 180, 210, "#ffffff", 0.75),
        ...stems.map(([x, y, turn], i) => move("draw", 0.1 + i * 0.05, line(`M200 330Q${200 + (x - 200) * 0.6} ${y + 90} ${x} ${y}`, turn ? "#6f9566" : "#5f8a5b", 5))),
        leaf(170, 316, -42, 1.15, 0.4, "#6f9a72"), leaf(230, 316, 42, 1.15, 0.45, "#5f8a66"), leaf(180, 300, -19, 1.12, 0.55, "#83aa7d"), leaf(224, 300, 19, 1.12, 0.6, "#6f9a72"),
        ...stems.map(([x, y, turn, s, c], i) => tulip(x, y, turn, s, c, 0.8 + i * 0.13)),
        // The paper: the far side first, then the fold in front.
        move("rise", 0.5, group(
          k.sheet("M96 244L150 222L200 262L250 222L306 244L236 404H166Z", k.linear([[0, "#d9b48a"], [1, "#a97a4e"]]), 5),
          k.sheet("M96 244C140 268 186 300 214 404H164Z", k.linear([[0, "#efd1a8"], [1, "#c2945f"]], [0, 0, 1, 1]), 4),
          k.sheet("M306 244C262 262 208 300 188 404H238Z", k.linear([[0, "#f5dbb6"], [0.6, "#dcb283"], [1, "#b98652"]], [1, 0, 0, 1]), 5),
          line("M290 252C254 272 216 310 200 372M276 250C246 268 218 292 206 326M114 254C146 272 172 292 186 318", "#a97a4e", 0.9, { opacity: 0.6 }),
        ), { "--y": "120px" }),
        at(201, 334, {}, move("grow", 1.7, [
          path("M-24 -6H24L22 8H-22Z", k.linear([[0, "#b9364a"], [1, "#7c1d31"]])),
          path("M0 0C-14 -26 -52 -26 -48 -4C-46 12 -16 10 0 0ZM0 0C14 -26 52 -26 48 -4C46 12 16 10 0 0Z", "#2a1016", { opacity: 0.2, transform: "translate(2 5)" }),
          path("M0 0C-14 -26 -52 -26 -48 -4C-46 12 -16 10 0 0Z", k.linear([[0, "#d2566a"], [1, "#8e2338"]])), path("M0 0C14 -26 52 -26 48 -4C46 12 16 10 0 0Z", k.linear([[0, "#d2566a"], [1, "#8e2338"]])),
          path("M-4 4L-22 48L-12 44L-6 52L4 6ZM4 4L20 50L12 45L4 54L-4 6Z", k.linear([[0, "#b9364a"], [1, "#7c1d31"]])), circle(0, 0, 8, k.ball("#c4445a")),
        ])),
      ];
    },
  },

  // Silk lanterns light up one after the other, clouds of gold behind them.
  redlantern: {
    height: 362,
    draw: (k) => {
      const gold = k.foil("gold");
      const swirl = "M0 0H74C92 0 92 -22 76 -22C64 -22 62 -8 72 -8M74 0C98 2 112 -14 104 -32C96 -50 68 -48 64 -32M64 -32C50 -44 28 -36 30 -20C31 -10 44 -10 44 -19M30 -20C16 -26 -2 -18 0 0";
      const cloud = (x: number, y: number, s: number, flip: boolean, start: number) => at(x, y, { size: s, flip }, move("draw", start, line(swirl, gold, 2.2 / s, { opacity: 0.85 }), { "--for": "2.2s" }));
      const lamp = (x: number, drop: number, r: number, start: number) => {
        const w = r * 1.24;
        const ribs = [0.96, 0.72, 0.42, 0.12].map((t) => `M${round(-r * 0.36 * t)} ${-r}C${round(-w * t * 1.24)} ${-r * 0.6} ${round(-w * t * 1.24)} ${r * 0.6} ${round(-r * 0.36 * t)} ${r}M${round(r * 0.36 * t)} ${-r}C${round(w * t * 1.24)} ${-r * 0.6} ${round(w * t * 1.24)} ${r * 0.6} ${round(r * 0.36 * t)} ${r}`).join("");
        const body = `M${-r * 0.36} ${-r}C${round(-w * 1.26)} ${-r * 0.62} ${round(-w * 1.26)} ${r * 0.62} ${-r * 0.36} ${r}H${r * 0.36}C${round(w * 1.26)} ${r * 0.62} ${round(w * 1.26)} ${-r * 0.62} ${r * 0.36} ${-r}Z`;
        const cap = (y: number) => [rect(-r * 0.42, y - 5, r * 0.84, 10, gold, { rx: 2 }), line(`M${-r * 0.42} ${y - 1.500}H${r * 0.42}`, "#7a531d", 0.8, { opacity: 0.6 })];
        return at(x, -6, {}, pendulum(start, 7, 1.6 + drop / 90, 17, ...[
          line(`M0 0V${drop - r}`, "#f0cf8a", 1.6),
          at(0, drop, {},
            path(body, "#2a0508", { opacity: 0.35, transform: "translate(5 12)" }), path(body, k.radial([[0, "#c8262c"], [1, "#7d0f18"]], 0.4, 0.35, 0.8)),
            move("lit", start * 2 + 1.2, [k.glow(0, 0, r * 2.5, "#ffb04a", 0.42), path(body, k.radial([[0, "#fff0b8"], [0.28, "#ffb04f"], [0.66, "#e2392f"], [1, "#a3151f"]], 0.5, 0.55, 0.62))]),
            line(ribs, "#5f0a12", 1, { opacity: 0.5 }), ...cap(-r), ...cap(r),
            line(`M0 ${r + 5}V${r + 16}`, "#f0cf8a", 1.8), circle(0, r + 20, 4.500, k.ball("#e9bd6b")),
            path(`M-6 ${r + 26}H6L9 ${r + 62}H-9Z`, k.linear([[0, "#e2392f"], [1, "#8e1019"]])), line(range(6).map((i) => `M${-5 + i * 2} ${r + 27}L${round(-7.500 + i * 3)} ${r + 62}`).join(""), "#ffb9a0", 0.6, { opacity: 0.55 }), rect(-7, r + 24, 14, 4, gold, { rx: 1 })),
        ]));
      };
      return [
        path("M-2 -2H402V374H-2Z", k.radial([[0, "#c5262b", 0.9], [0.6, "#a11a22", 0.4], [1, "#8f1720", 0]], 0.5, 0.36, 0.62)),
        cloud(14, 122, 0.92, false, 0.2), cloud(392, 196, 1, true, 0.35), cloud(-22, 300, 1.05, false, 0.5), cloud(424, 330, 0.9, true, 0.65), cloud(150, 344, 0.72, false, 0.8),
        k.dust(30, [10, 10, 380, 330], "#f3d794", 5, 1.5),
        lamp(84, 98, 40, 0.4), lamp(322, 126, 46, 0.9), lamp(200, 176, 66, 1.4),
      ];
    },
  },

  // Ink on paper: an old branch, and the first blossoms of the year on it.
  plumbranch: {
    height: 348,
    draw: (k) => {
      const ink = "#2f2422";
      const d = dice(17);
      const branch = "M414 52C372 66 352 60 330 84C312 104 292 98 270 122C250 144 226 138 204 164C186 186 158 184 138 208C124 224 104 226 84 246L78 242C94 222 112 214 126 198C146 174 172 174 190 152C210 126 238 126 256 106C274 84 298 86 314 70C338 44 372 46 414 24Z";
      const twigs = ["M322 84C308 62 306 42 290 22", "M262 118C250 92 226 84 214 56", "M206 160C222 186 252 190 268 216", "M140 204C130 178 106 170 98 146", "M330 80C346 104 372 108 384 134", "M96 236C74 236 58 226 40 230"];
      const flowers: [number, number, number, string][] = [
        [290, 22, 17, "#c93a3f"], [214, 56, 21, "#d95a5a"], [236, 96, 24, "#b92831"], [98, 146, 20, "#d95a5a"], [268, 216, 20, "#c93a3f"], [168, 178, 27, "#c93a3f"],
        [384, 134, 19, "#e58a84"], [306, 92, 25, "#d95a5a"], [118, 212, 21, "#e58a84"], [40, 230, 15, "#c93a3f"], [350, 62, 18, "#b92831"],
      ];
      const buds: [number, number][] = [[303, 46], [224, 72], [256, 196], [104, 164], [372, 114], [62, 228], [196, 146], [84, 244]];
      return [
        // The sun as a wash of thin colour.
        move("show", 0.1, group(circle(246, 176, 118, k.radial([[0, "#e2574c", 0.3], [0.86, "#e2574c", 0.2], [0.97, "#d8453f", 0.3], [1, "#d8453f", 0]])), ...range(7).map((i) => ellipse(200 + i * 15, 246 + (i % 3) * 9, 40, 3.500, "var(--card)", { opacity: 0.5 })))),
        move("draw", 0.3, line("M414 40C340 58 300 90 262 114C220 140 180 160 138 202C118 220 98 230 80 244", ink, 7, { opacity: 0.25, transform: "translate(3 7)" }), { "--for": "2s" }),
        move("from", 0.3, [
          path(branch, k.linear([[0, "#4a3a35"], [0.5, ink], [1, "#1b1413"]])),
          line("M396 42C350 58 324 72 300 92M256 118C226 138 208 150 188 172M150 194C130 212 112 220 92 238", "#8a7a72", 1.3, { opacity: 0.5, "stroke-dasharray": "13 7 4 9" }),
          ...range(9).map((i) => { const t = i / 8; return ellipse(392 - t * 296 + d(-3, 3), 46 + t * 188 + d(-7, 3), d(3, 6), d(2, 3.500), "#1b1413", { opacity: 0.55 }); }),
        ], { "--x": "130px", "--y": "-60px", "--for": "1.6s" }),
        ...twigs.map((t, i) => move("draw", 1.1 + i * 0.1, line(t, ink, i % 2 ? 2.4 : 3.1))),
        ...buds.map(([x, y], i) => at(x, y, {}, move("grow", 1.8 + i * 0.07, [circle(0, 0, 5.500, k.ball("#c93a3f")), path("M-5 3Q0 8 5 3Q2 1 0 3Q-2 1 -5 3Z", "#5b2a26")]))),
        ...flowers.map(([x, y, r, c], i) => at(x, y, {}, plum(r, c, 1.7 + i * 0.13, i * 31))),
        ...[[150, 300, 40], [206, 326, 130], [92, 318, 220], [300, 300, 300]].map(([x, y, r], i) => at(x, y, { size: 0.8 }, falling(3 + i * 1.1, 5.2, i % 2 ? 50 : -50, 150, 200, at(0, 0, { turn: r }, path("M0 0C-9 -4 -9 -15 0 -18C9 -15 9 -4 0 0Z", ["#d95a5a", "#e58a84", "#c93a3f"][i % 3], { opacity: 0.85 }))))),
        // The seal of the painter: 春, spring.
        at(340, 268, { turn: -3 }, move("drop", 3, [
          rect(-19, -19, 38, 38, "#b3202a", { rx: 4 }), rect(-15.500, -15.500, 31, 31, "none", { rx: 2, stroke: "#fbeee0", "stroke-width": 1.4 }), glyph("春", 0, 1, 24, "#fbeee0"),
        ])),
      ];
    },
  },

  // Cut from one red sheet: a window of blossoms around the sign of the year.
  papercut: {
    height: 372,
    draw: (k, sign = "春") => {
      const red = k.linear([[0, "#c9252d"], [1, "#96131d"]], [0, 0, 1, 1]);
      const gap = "var(--card)";
      const ring = (n: number, r: number, part: (i: number) => ReturnType<typeof group>, turn = 0) => range(n).map((i) => at(0, 0, { turn: turn + (i * 360) / n }, at(0, -r, {}, part(i))));
      const drop = "M0 -11C7 -4 7 6 0 11C-7 6 -7 -4 0 -11Z";
      const petal = (s: number) => path(`M0 0C${-s * 0.62} ${-s * 0.3} ${-s * 0.5} ${-s} 0 ${-s * 0.86}C${s * 0.5} ${-s} ${s * 0.62} ${-s * 0.3} 0 0Z`, gap);
      const flower = (s: number) => group(...range(5).map((i) => at(0, 0, { turn: i * 72 }, petal(s), line(`M0 ${-s * 0.3}V${-s * 0.62}`, "#b51c26", 1.3))), circle(0, 0, s * 0.17, "#b51c26"), circle(0, 0, s * 0.08, gap));
      return [
        ...range(24).map((i) => at(200, 192, { turn: i * 15 }, move("show", 0.1, path("M0 0L-13 -260H13Z", "#fff6dc", { opacity: i % 2 ? 0.16 : 0 })))),
        at(200, 192, {}, move("grow", 0.2, [
          // Its shadow, then the scalloped sheet itself.
          group(...range(32).map((i) => { const a = (i / 32) * 6.283; return circle(Math.cos(a) * 152 + 4, Math.sin(a) * 152 + 11, 16, "#3a0a0e", { opacity: 0.1 }); }), circle(4, 11, 154, "#3a0a0e", { opacity: 0.16 })),
          ...range(32).map((i) => { const a = (i / 32) * 6.283; return circle(Math.cos(a) * 152, Math.sin(a) * 152, 16, "#ad1a24"); }), circle(0, 0, 154, red),
        ], { "--for": "1.2s" })),
        at(200, 192, {}, move("show", 0.9, [
          ...ring(32, 152, () => circle(0, 0, 4.200, gap)), circle(0, 0, 139, "none", { stroke: gap, "stroke-width": 2 }),
          ...ring(24, 126, (i) => (i % 3 ? path(drop, gap, { transform: "scale(0.8)" }) : circle(0, 0, 5, gap))),
        ])),
        at(200, 192, {}, ...ring(8, 92, (i) => group(move("open", 1.2 + i * 0.1, flower(i % 2 ? 21 : 27)))),
          ...ring(8, 90, (i) => group(move("grow", 1.7 + i * 0.06, [path("M-5 24C-15 12 -14 -4 0 -14C-1 0 2 12 -5 24Z", gap), line("M-6 18C-9 8 -7 0 -2 -8", "#b51c26", 1.2)])), 22.5)),
        at(200, 192, {}, move("grow", 1.5, [
          circle(0, 0, 58, gap), circle(0, 0, 58, "none", { stroke: "#96131d", "stroke-width": 1, opacity: 0.4 }), circle(0, 0, 52, "none", { stroke: red, "stroke-width": 2.4 }),
          ...range(4).map((i) => at(0, 0, { turn: 45 + i * 90 }, path("M-7 -47Q0 -40 7 -47Q5 -36 0 -35Q-5 -36 -7 -47Z", red))),
        ])),
        at(200, 192, {}, move("show", 2, glyph(sign, 0, 3, 62, "#a81722"))),
        at(200, 192, {}, move("flash", 2.6, [k.glow(0, 0, 90, "#fff6dc", 0.9), path(gleam(70), "#ffffff")])),
      ];
    },
  },
};
