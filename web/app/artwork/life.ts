// Weddings, love, parents and everything personal.
import {
  at, circle, cloud, dark, dice, type Drawing, ellipse, gleam, group, light, line, mix, move, path, play, range, rect, ride, ridge, round, waves,
} from "./kit";
import { birds, boat, calm, falling, fireflies, flutter, land, soft, span, tide, wings } from "./motion";

const heart = (s: number) =>
  `M0 ${s * 0.9}C${-s * 0.34} ${s * 0.52} ${-s} ${s * 0.12} ${-s} ${-s * 0.42}C${-s} ${-s * 0.94} ${-s * 0.3} ${-s * 1.04} 0 ${-s * 0.52}C${s * 0.3} ${-s * 1.04} ${s} ${-s * 0.94} ${s} ${-s * 0.42}C${s} ${s * 0.12} ${s * 0.34} ${s * 0.52} 0 ${s * 0.9}Z`;

export const life: Record<string, Drawing> = {
  // Eucalyptus and white blossoms are bound into an arch.
  wreath: {
    height: 322,
    draw: (k) => {
      const spot = (deg: number, r = 1) => {
        const a = (deg * Math.PI) / 180;
        return [200 + Math.cos(a) * 166 * r, 204 + Math.sin(a) * 176 * r];
      };
      const stems = range(84).map((i) => 149 + i * 2.92);
      const white = "#f6e9dc";
      const flower = (deg: number, size: number, start: number, r = 1, blush = "#eec9b8") => {
        const [x, y] = spot(deg, r);
        return at(x, y, { size, turn: deg }, k.bloom([[6, 34, 0.62, white], [5, 25, 0.62, blush]], start), at(0, 0, {}, move("grow", start + 0.6, k.stamens(7))));
      };
      return [
        move("draw", 0.1, line("M56 292A166 176 0 0 1 200 28", "#8a7a5c", 2.6)), move("draw", 0.1, line("M344 292A166 176 0 0 0 200 28", "#8a7a5c", 2.6)),
        ...stems.map((deg, i) => {
          const [x, y] = spot(deg, 1 + ((i % 3) - 1) * 0.045);
          const left = deg < 270;
          const start = 0.3 + (left ? deg - 150 : 390 - deg) * 0.0085;
          const along = deg + (left ? 90 : -90);
          const tone = ["#8fae93", "#6f9480", "#b2c8ae", "#7d9f78"][i % 4];
          return at(x, y, { turn: along + (i % 2 ? 48 : -48) }, move(i % 3 ? "grow" : "grow sway", start, i % 5 === 2 ? k.leaf(38, 9, "#a9bf96") : k.coin(8 + (i % 3) * 1.8, tone)));
        }),
        ...range(16).map((i) => { const deg = 156 + i * 15.2; const [x, y] = spot(deg, i % 2 ? 1.09 : 0.9); return at(x, y, {}, move("grow", 1.2 + (i % 8) * 0.08, [line(`M0 0L${i % 2 ? -5 : 5} 9`, "#8a7a5c", 0.8), circle(0, 0, 3.3, k.ball(i % 3 ? "#f6efe2" : "#d9b37c"))])); }),
        flower(170, 1.1, 1.3), flower(192, 0.82, 1.5, 1.04, "#f2d3bd"), flower(154, 0.74, 1.6, 0.98), flower(212, 0.56, 1.7, 0.96),
        flower(10, 1.06, 1.4), flower(-12, 0.78, 1.6, 1.03, "#f2d3bd"), flower(27, 0.7, 1.7, 0.98), flower(-34, 0.54, 1.8, 0.96),
        flower(270, 0.66, 1.9, 1, "#f3dcd0"), flower(252, 0.44, 2, 1.02), flower(288, 0.44, 2.05, 1.02),
      ];
    },
  },

  // Two rings roll towards each other and meet on a ribbon.
  rings: {
    height: 330,
    draw: (k) => {
      const band = (r: number, w: number, part: Record<string, string | number> = {}) => [
        circle(3, 11, r, "none", { stroke: "#27333f", "stroke-width": w, opacity: 0.2 }),
        circle(0, 0, r, "none", { stroke: k.linear([[0, "#fff4cf"], [0.18, "#e3b65f"], [0.36, "#8d5f22"], [0.52, "#f6d88f"], [0.68, "#b98336"], [0.86, "#fff0c2"], [1, "#9b6a2a"]], [0, 0, 1, 1]), "stroke-width": w, ...part }),
        circle(0, 0, r + w * 0.36, "none", { stroke: "#fff8e0", "stroke-width": 1.5, opacity: 0.85, ...part }), circle(0, 0, r - w * 0.42, "none", { stroke: "#6d4618", "stroke-width": 1.5, opacity: 0.55, ...part }), circle(0, 0, r - w * 0.12, "none", { stroke: "#fff3cd", "stroke-width": 2.2, opacity: 0.4, ...part }),
      ];
      const stone = [
        path("M-26 -2L-15 -20H15L26 -2L0 30Z", k.linear([[0, "#ffffff"], [0.5, "#cfe4f3"], [1, "#8fb2cc"]], [0, 0, 1, 1]), { stroke: "#ffffff", "stroke-width": 1 }),
        path("M-26 -2H26L0 30ZM-15 -20L-9 -2L0 -20L9 -2L15 -20", "none", { stroke: "#ffffff", "stroke-width": 1, "stroke-linejoin": "round" }), path("M-9 -2L0 30L9 -2Z", "#ffffff", { opacity: 0.75 }), path("M-26 -2L-15 -20L-9 -2Z", "#7fa6c4", { opacity: 0.45 }), path("M15 -20L26 -2H9Z", "#5f8bab", { opacity: 0.4 }),
      ];
      // They roll as far as they turn, touch with a small spring, and lie still.
      const roll = (side: 1 | -1, ring: ReturnType<typeof band>) => ride(0.8, 6, (t) => {
        const far = 270 * (1 - land(span(t, 0, 3.6))) + 7 * Math.exp(-1.6 * Math.max(0, t - 3)) * Math.sin(Math.max(0, t - 3) * 4.6) * calm(t, 6, 1.5);
        return { x: side * far, turn: (side * far * 57.3) / 82, opacity: span(t, 0, 0.5) };
      }, ...ring);
      return [
        k.glow(200, 150, 210, "#ffffff", 0.85),
        ...[[50, 268, -28, 1], [86, 292, 14, 0.8], [350, 268, 208, 1], [316, 292, 166, 0.8], [30, 232, -62, 0.7], [372, 234, 242, 0.7]].map(([x, y, r, s], i) => at(x, y, { turn: r, size: s }, move("grow sway", 1.3 + i * 0.09, k.leaf(66, 17, i % 2 ? "#9fb1a4" : "#7c9589")))),
        move("from", 0.1, k.sheet("M-20 262C50 222 100 300 178 268S310 232 420 276V308C320 262 262 296 186 304S60 262 -20 298Z", k.linear([[0, "#ffffff"], [0.4, "#e9eef4"], [1, "#b7c4d1"]]), 5), { "--x": "-300px" }),
        at(146, 168, {}, roll(-1, band(82, 19))),
        at(252, 176, {}, roll(1, band(82, 15))),
        // The crossing on top belongs to the first ring, so the two are linked.
        at(146, 168, {}, move("show", 3.2, band(82, 19, { pathLength: 360, "stroke-dasharray": "34 326", "stroke-dashoffset": 50 }).slice(1))),
        at(252, 74, {}, move("drop", 3.5, [path("M-13 26L-20 4L-13 10ZM13 26L20 4L13 10Z", "#b98336"), ...stone])),
        at(252, 66, {}, move("flash", 4.2, [k.glow(0, 0, 64, "#ffffff", 0.95), path(gleam(62), "#ffffff")])),
        ...[[70, 262, 0.9, 1.5], [104, 286, 0.56, 1.7], [336, 268, 0.82, 1.6]].map(([x, y, s, t]) => at(x, y, { size: s }, k.bloom([[6, 34, 0.62, "#fbf7f1"], [5, 24, 0.62, "#ecdcd2"]], t), move("grow", t + 0.5, k.stamens(7)))),
      ];
    },
  },

  // Year after year lies down around a carved heart.
  rosewood: {
    height: 340,
    draw: (k) => {
      const d = dice(41);
      const wobble = (r: number, seed: number) => {
        const s = dice(seed);
        const p = range(14).map((i) => { const a = (i / 14) * 6.283; const l = r * (1 + Math.sin(a * 2 + 0.6) * 0.045 + s(-0.012, 0.012)); return [200 + Math.cos(a) * l * 1.05, 172 + Math.sin(a) * l * 0.96]; });
        return "M" + p.map(([x, y], i) => { const [x1, y1] = p[(i + 1) % 14]; return `${i ? "" : `${round((x + x1) / 2)} ${round((y + y1) / 2)}`}Q${round(p[(i + 1) % 14][0])} ${round(p[(i + 1) % 14][1])} ${round((x1 + p[(i + 2) % 14][0]) / 2)} ${round((y1 + p[(i + 2) % 14][1]) / 2)}`; }).join("") + "Z";
      };
      const carved = heart(50);
      return [
        // Planks of the table.
        ...range(5).map((i) => rect(-2, i * 70 - 4, 404, 69, k.linear([[0, mix("#5e372e", "#4b2c26", (i % 3) / 2)], [1, "#3d221d"]]))),
        line(range(34).map((i) => { const y = i * 10 + d(-3, 3); return `M-4 ${round(y)}C90 ${round(y + d(-5, 5))} 210 ${round(y + d(-6, 6))} 404 ${round(y + d(-4, 4))}`; }).join(""), "#2a1511", 0.9, { opacity: 0.45 }),
        path("M-2 -2H402V342H-2Z", k.radial([[0, "#ffce9e", 0.22], [1, "#1a0a08", 0.42]], 0.5, 0.45, 0.72)),
        move("grow", 0.1, at(0, 0, {}, path(wobble(150, 5), "#120605", { opacity: 0.45, transform: "translate(4 14)" }), path(wobble(150, 5), k.linear([[0, "#7a4c33"], [1, "#3a1f15"]])), line(wobble(147, 5), "#2a140d", 3, { "stroke-dasharray": "9 4 3 5" }), path(wobble(139, 5), k.radial([[0, "#c97f5a"], [0.35, "#e3ab7e"], [0.8, "#edc498"], [1, "#d39d6c"]]))), { "--o": "200px 172px" }),
        ...range(15).map((i) => move("draw", 0.5 + i * 0.1, line(wobble(14 + i * 8.4 + d(-1.5, 1.5), 60 + i), i % 4 === 2 ? "#8d5232" : "#b07248", i % 4 === 2 ? 1.9 : 1.05, { opacity: 0.8 }))),
        move("show", 1.8, line("M200 172L326 122M200 172L122 286M200 172L98 100", "#6d3c22", 1.3, { opacity: 0.6 })),
        at(200, 172, {},
          move("draw", 2, line(carved, "#3a1a0e", 8)), move("draw", 2.05, line(carved, "#6d2f1b", 5)),
          move("show beat", 3.4, group(path(carved, k.radial([[0, "#a4483a"], [1, "#7a2a22"]], 0.4, 0.3, 0.8)), line(carved, "#ffe3c0", 1.2, { transform: "translate(0 2.6)", opacity: 0.8 }), line(carved, "#2f120a", 3)))),
        ...range(9).map((i) => at(d(60, 340), d(270, 330), { size: d(0.7, 1.2) }, falling(3 + i * 0.22, 3.2, 0, 90, 160, ...[path("M0 0Q8 -9 18 -3Q12 0 13 6Q6 2 0 0Z", "#120605", { opacity: 0.4, transform: "translate(2 4)" }), path("M0 0Q8 -9 18 -3Q12 0 13 6Q6 2 0 0Z", i % 2 ? "#e9bd90" : "#cf966a")]))),
        ...[[66, 60, 30, 0.95, "#c98a75"], [92, 40, 60, 0.7, "#e0a58f"], [342, 292, 210, 0.9, "#c98a75"], [318, 312, 176, 0.7, "#e0a58f"]].map(([x, y, r, s, c], i) => at(+x, +y, { turn: +r, size: +s }, move("grow sway", 2.5 + i * 0.1, k.leaf(58, 17, dark(String(c), 0.05))))),
        k.hem(340),
      ];
    },
  },

  // Dusk in the garden; the bulbs come on along the string.
  lantern: {
    height: 350,
    draw: (k) => {
      const ropes: [number[], number][] = [[[-10, 40, 120, 128, 236, 38], 0], [[236, 38, 330, 108, 412, 30], 5], [[-10, 116, 70, 190, 176, 128], 9]];
      const on = (q: number[], t: number) => [0, 1].map((i) => (1 - t) ** 2 * q[i] + 2 * (1 - t) * t * q[i + 2] + t * t * q[i + 4]);
      const paper = (x: number, y: number, r: number, c: string, t: number) => group(
        at(x, y, {}, move("hang", 0.3 + t * 0.1, [
          line("M0 -4V14", "#1b1022", 1.2),
          at(0, 14 + r, {}, ellipse(3, 7, r, r * 1.04, "#0d0610", { opacity: 0.35 }), ellipse(0, 0, r, r * 1.04, k.ball(dark(c, 0.5))), line([0.94, 0.7, 0.36].map((s) => `M0 ${-r}C${-r * s * 1.3} ${-r * 0.6} ${-r * s * 1.3} ${r * 0.6} 0 ${r}C${r * s * 1.3} ${r * 0.6} ${r * s * 1.3} ${-r * 0.6} 0 ${-r}`).join(""), "#1b1022", 0.7, { opacity: 0.4 }), rect(-r * 0.34, -r * 1.12, r * 0.68, 4.5, "#1b1022", { rx: 1 }), rect(-r * 0.34, r * 0.96, r * 0.68, 4.5, "#1b1022", { rx: 1 }), line(`M0 ${r * 1.04}V${r * 1.04 + 18}`, "#e0a45c", 1.8)),
          at(0, 14 + r, {}, move("lit", 1.8 + t * 0.42, [
            k.glow(0, 0, r * 2.9, c, 0.6), ellipse(0, 0, r, r * 1.04, k.radial([[0, "#fffbe4"], [0.35, light(c, 0.45)], [0.8, c], [1, dark(c, 0.28)]], 0.5, 0.56, 0.6)),
            line(range(7).map((i) => { const yy = -r * 0.84 + i * r * 0.28; const w = Math.sqrt(1 - (yy / r) ** 2) * r; return `M${round(-w)} ${round(yy)}Q0 ${round(yy + 5)} ${round(w)} ${round(yy)}`; }).join(""), dark(c, 0.45), 0.9, { opacity: 0.45 }),
          ])),
        ])),
      );
      return [
        k.sky(350, [[0, "#1d1433"], [0.45, "#4b2f5c"], [0.72, "#a7566a"], [0.86, "#e58f6b"], [1, "#3b2a45"]]),
        k.dust(60, [0, 0, 400, 190], "#fff1df", 9, 1.2),
        move("rise", 0.1, path(ridge([[-10, 262], [70, 236], [160, 256], [260, 232], [340, 250], [410, 236]], 354), "#6d3f62")),
        ...[[26, 288, 52], [372, 284, 58], [334, 288, 34], [66, 290, 32]].map(([x, y, r], i) => at(x, y, {}, move("stand", 0.2 + i * 0.08, [line(`M0 10V${-r * 0.6}`, "#1f1430", 7), ...range(16).map((n) => { const a = n * 2.4; const l = r * Math.sqrt(n / 16) * 0.85; return circle(Math.cos(a) * l, -r * 1.2 + Math.sin(a) * l * 0.9, r * 0.4, n % 3 ? "#2b1b3f" : "#3a2550"); })]))),
        move("rise", 0.25, k.layer(ridge([[-10, 296], [100, 282], [220, 292], [330, 280], [410, 290]], 354), k.linear([[0, "#33213f"], [1, "#1f1430"]]), 3)),
        at(204, 306, {}, move("rise", 0.5, [
          ellipse(0, 25, 96, 8, "#0d0610", { opacity: 0.4 }), path("M-62 -12H62L72 22H-72Z", k.linear([[0, "#fff2e2"], [1, "#c79f9a"]])), path("M-62 -12H62L64 -5H-64Z", "#ffffff"), line("M-40 -5L-46 22M-14 -5L-16 22M14 -5L16 22M40 -5L46 22", "#a57b80", 1, { opacity: 0.6 }),
          path("M-104 24V-8Q-104 -30 -92 -30T-80 -8V24H-85V4H-99V24ZM104 24V-8Q104 -30 92 -30T80 -8V24H85V4H99V24Z", "#1a1026"),
          path("M-30 -12V-34H-22V-12ZM-28 -34V-42H-24V-34Z", "#3f6b55"), path("M-10 -30H0Q0 -20 -5 -20T-10 -30ZM8 -30H18Q18 -20 13 -20T8 -30Z", "#e9b867", { opacity: 0.9 }), line("M-5 -20V-12M-9 -12H-1M13 -20V-12M9 -12H17", "#ffe9c4", 1.2),
        ])),
        at(236, 294, {}, k.flame(5, 1.5)),
        ...ropes.map(([q], i) => move("draw", 0.05 + i * 0.12, line(`M${q[0]} ${q[1]}Q${q.slice(2).join(" ")}`, "#1b1022", 1.7))),
        ...[[0, 0.2, 22, "#ff9e57"], [0, 0.46, 29, "#ffc463"], [0, 0.78, 21, "#ffe0a0"], [1, 0.26, 24, "#ff8a6a"], [1, 0.64, 30, "#ffb257"], [2, 0.3, 21, "#ffe0a0"], [2, 0.7, 23, "#ff8a6a"]].map(([rope, t, r, c], i) => { const [x, y] = on(ropes[+rope][0], +t); return paper(x, y, +r, String(c), i); }),
        fireflies(3.4, 20, [[60, 250], [112, 232], [150, 268], [300, 246], [346, 262], [262, 222], [30, 214]], "#ffe08a"),
        move("lit", 2.3, ellipse(204, 326, 170, 22, k.radial([[0, "#ffc472", 0.5], [1, "#ffc472", 0]]))),
        k.hem(350),
      ];
    },
  },

  // A bunch of peonies; the big one opens petal by petal.
  peony: {
    height: 360,
    draw: (k) => {
      const peony = (x: number, y: number, s: number, tone: string, start: number, turn: number) => at(x, y, { size: s }, k.bloom([[8, 84, 0.52, light(tone, 0.26)], [8, 70, 0.52, light(tone, 0.12)], [7, 55, 0.54, tone], [7, 41, 0.56, dark(tone, 0.12)], [5, 27, 0.6, dark(tone, 0.24)]], start, turn), move("grow", start + 1.3, k.stamens(10, "#f0c25e")));
      return [
        k.glow(200, 190, 210, "#ffffff", 0.7),
        ...[[200, 220, 206, 1.9], [196, 236, 172, 1.7], [220, 226, -26, 1.9], [214, 240, 10, 1.75], [170, 170, 236, 1.7], [236, 166, -58, 1.7], [200, 150, 270, 1.5], [140, 250, 150, 1.3], [262, 252, 32, 1.3]].map(([x, y, r, s], i) => at(x, y, { turn: r, size: s }, move("grow", 0.2 + i * 0.08, k.leaf(82, 19, ["#5f8a6b", "#7da383", "#47705a"][i % 3])))),
        ...[[112, 62, 200, 170], [292, 56, 210, 170], [44, 150, 180, 200], [360, 148, 226, 200]].map(([x, y, tx, ty], i) => group(move("draw", 0.3, line(`M${tx} ${ty}Q${(x + tx) / 2} ${y + 30} ${x} ${y}`, "#5f8a6b", 2.6)), at(x, y, { turn: (x - 200) * 0.2 }, move("grow", 1 + i * 0.1, [path("M0 14C-20 10 -20 -16 0 -24C20 -16 20 10 0 14Z", k.ball("#d8708d")), path("M0 -24C-8 -8 -8 6 0 14C8 6 8 -8 0 -24Z", "#eb9fb3", { opacity: 0.8 }), path("M0 16C-14 14 -19 4 -17 -5Q-8 2 0 -3Q8 2 17 -5C19 4 14 14 0 16Z", "#5f8a6b")])))),
        ...range(20).map((i) => { const r = dice(i + 90); const a = r(3.4, 6); const l = r(130, 178); return at(200 + Math.cos(a) * l, 206 + Math.sin(a) * l * 0.95, {}, move("grow twinkle", 1.3 + i * 0.04, circle(0, 0, r(2.2, 4), k.ball(i % 3 ? "#fff6f2" : "#f0b9c6")))); }),
        peony(108, 252, 0.78, "#e0708f", 0.6, 10), peony(300, 246, 0.83, "#ea94a6", 1.1, 30), peony(204, 180, 1.12, "#d6587c", 1.6, 0),
        at(322, 112, { turn: 22, size: 0.8 }, flutter(3.6, 9, [-230, -70], wings(3.6, 13, 11,
          path("M0 0C-10 -26 -36 -24 -32 -6C-30 4 -14 6 0 0C-14 6 -20 20 -8 20C-2 18 0 8 0 0C10 -26 36 -24 32 -6C30 4 14 6 0 0C14 6 20 20 8 20C2 18 0 8 0 0Z", k.linear([[0, "#fff6e8"], [1, "#e9b48a"]]), { stroke: "#7a3b2c", "stroke-width": 0.8 }), line("M0 -4V14M0 -4Q-4 -14 -8 -15M0 -4Q4 -14 8 -15", "#5d2f22", 1.5)))),
      ];
    },
  },

  // From an acorn to the big oak with a swing on it.
  oak: {
    height: 390,
    draw: (k) => {
      const trunk = "M166 352C180 322 180 292 176 262C172 236 156 220 126 204L132 196C156 206 172 212 182 224C184 196 176 172 158 148L167 143C184 162 194 182 198 204C202 176 212 152 236 128L243 135C224 158 216 186 216 212C228 196 250 188 280 182L282 191C250 200 232 218 226 246C221 286 226 322 242 352C222 344 216 350 206 355C196 348 184 346 166 352Z";
      const d = dice(29);
      const crown = range(150).map((i) => { const a = i * 2.39996; const l = Math.sqrt(i / 150); return { x: 204 + Math.cos(a) * l * 156, y: 138 + Math.sin(a) * l * 108, r: d(12, 21), t: l, c: i }; }).sort((a, b) => a.y - b.y);
      const lobes = "M0 0C2 -4 6 -3 7 -7C11 -11 15 -8 16 -6C20 -10 25 -8 25 -4C29 -5 32 -2 34 0C32 2 29 5 25 4C25 8 20 10 16 6C15 8 11 11 7 7C6 3 2 4 0 0Z";
      const tones = ["#d8a045", "#c07a34", "#8b9a56", "#6f8850", "#e2b863", "#a9602e"];
      return [
        k.glow(204, 150, 230, "#ffe2a4", 0.34),
        move("rise", 0.1, path(ridge([[-10, 330], [90, 306], [200, 322], [310, 300], [410, 318]], 394), k.linear([[0, "#6d8f8b"], [1, "#41605f"]]))),
        move("rise", 0.15, k.layer(ridge([[-10, 356], [110, 338], [220, 348], [320, 338], [410, 354]], 394), k.linear([[0, "#8b9a56"], [1, "#4e6440"]]), 4)),
        at(206, 356, {}, move("stand", 0.3, at(-206, -356, {}, ellipse(214, 356, 74, 7, "#14201c", { opacity: 0.4 }), path(trunk, "#14100c", { opacity: 0.3, transform: "translate(5 3)" }), path(trunk, k.linear([[0, "#4b3222"], [0.35, "#a07650"], [0.6, "#7a5437"], [1, "#38241a"]], [0, 0, 1, 0])), line("M190 346C200 310 194 270 192 240M208 350C212 300 204 260 206 226M224 344C214 306 216 270 218 236M188 330q8 -12 4 -26", "#2e1c12", 1.6, { opacity: 0.55 })), { "--for": "1.5s" })),
        ...crown.map(({ x, y, r, t, c }) => { const tone = tones[c % 6]; return at(x, y, {}, move(c % 4 ? "grow" : "grow sway", 1 + t * 0.9 + (c % 7) * 0.03, [circle(0, 5, r, "#14100c", { opacity: 0.16 }), ...range(3).map((n) => at(0, 0, { turn: c * 47 + n * 120, size: r / 19 }, path(lobes, n ? tone : light(tone, 0.2)), line("M2 0H30", dark(tone, 0.35), 0.9, { opacity: 0.6 })))])); }),
        at(278, 190, {}, ride(2.3, 20, (t) => ({ turn: 11 * Math.sin(t * 1.95) * soft(span(t, 0, 4)) * calm(t, 20, 11), opacity: span(t, 0, 0.8) }), ...[line("M-14 0V128M14 0V128", "#e6d3ae", 1.5), rect(-20, 128, 40, 5.5, k.linear([[0, "#c08a55"], [1, "#6d4526"]]), { rx: 1.5 })])),
        at(92, 350, {}, move("rise", 1.9, [ellipse(2, 12, 40, 4.5, "#14201c", { opacity: 0.4 }), rect(-34, -8, 68, 5, "#a9764a", { rx: 1 }), rect(-34, -22, 68, 5, "#a9764a", { rx: 1 }), rect(-34, -30, 68, 5, "#bd8857", { rx: 1 }), line("M-27 -30V11M27 -30V11", "#4b3222", 3.5)])),
        ...[[126, 366, 20, 0.9], [250, 370, 160, 0.8], [320, 362, 70, 0.85], [58, 374, 230, 0.75], [186, 374, 300, 0.8]].map(([x, y, r, s], i) => at(x, y, { size: s }, falling(3 + i * 0.9, 5.5, i % 2 ? 60 : -60, 220, 200, at(0, 0, { turn: r }, ...[path(lobes, "#14100c", { opacity: 0.3, transform: "translate(1 3)" }), path(lobes, tones[i % 6])])))),
        at(346, 366, { turn: 16 }, move("drop", 2.7, [ellipse(2, 12, 11, 3, "#14201c", { opacity: 0.4 }), path("M-8 -2Q-9 11 0 15Q9 11 8 -2Z", k.ball("#c98f47")), path("M-10.5 -1Q-10 -12 0 -12T10.500 -1Q0 3 -10.5 -1Z", k.ball("#6d4526")), line("M0 -12V-17", "#4b3222", 2)])),
      ];
    },
  },

  // The road unrolls towards the sun, a balloon goes ahead.
  horizon: {
    height: 360,
    draw: (k) => {
      const field = (d: string, c: string, start: number) => move("rise", start, k.layer(d, k.linear([[0, light(c, 0.24)], [1, dark(c, 0.1)]]), 5));
      return [
        k.sky(360, [[0, "#cfe3e2", 0], [0.3, "#e3ebe0"], [0.46, "#fbdcb4"], [0.56, "#f8b98b"]]),
        move("rise", 0.2, [k.glow(214, 172, 170, "#fff0c0", 0.95), circle(214, 172, 40, k.radial([[0, "#ffffff"], [0.6, "#ffe7ae"], [1, "#fbb873"]]))], { "--y": "110px", "--for": "3s" }),
        ...[[20, 92, 104, 0.4, "-90px"], [286, 70, 110, 0.6, "90px"]].map(([x, y, w, t, from]) => at(+x, +y, {}, move("from drift", +t, k.sheet(cloud(+w), "#fffdf6", 4), { "--x": String(from), "--for": "3s" }))),
        field(ridge([[-10, 196], [70, 162], [150, 188], [230, 200], [310, 166], [410, 190]], 364), "#9fc0c0", 0.15),
        field(ridge([[-10, 216], [90, 196], [190, 210], [290, 192], [410, 214]], 364), "#6fa3a4", 0.3),
        field(ridge([[-10, 246], [80, 226], [200, 224], [310, 234], [410, 222]], 364), "#86a86f", 0.45),
        move("rise", 0.5, line(range(7).map((i) => `M${-10 + i * 24} ${244 - i}Q${20 + i * 30} 280 ${-20 + i * 14} 330`).join(""), "#5f8250", 1.2, { opacity: 0.5 })),
        field(ridge([[-10, 286], [120, 262], [230, 258], [330, 274], [410, 254]], 364), "#54857a", 0.6),
        at(200, 362, {}, move("stand", 0.9, at(-200, -362, {},
          path("M209 211H215C214 222 248 230 236 250C222 274 186 270 192 290C200 316 286 320 290 364H164C170 330 112 312 126 280C136 256 206 252 212 238C216 228 204 222 209 211Z", "#0d0610", { opacity: 0.2, transform: "translate(0 5)" }),
          path("M209 211H215C214 222 248 230 236 250C222 274 186 270 192 290C200 316 286 320 290 364H164C170 330 112 312 126 280C136 256 206 252 212 238C216 228 204 222 209 211Z", k.linear([[0, "#fff4de"], [0.5, "#efd5ae"], [1, "#cfa87a"]])),
          line("M212 216C212 224 236 232 226 246C212 264 150 266 158 288C168 312 228 322 228 360", "#ffffff", 2.2, { "stroke-dasharray": "7 8", opacity: 0.85 }),
        ), { "--for": "1.8s" })),
        ...[[60, 262, 44], [82, 266, 34], [36, 268, 34], [330, 258, 46], [356, 262, 36], [308, 262, 30]].map(([x, y, s], i) => at(x, y, {}, move("stand", 1.1 + i * 0.08, k.pine(s, "#2f6660")))),
        ...[[340, 312, 26], [364, 322, 32], [44, 322, 30], [82, 332, 22]].map(([x, y, r], i) => at(x, y, {}, move("stand sway", 1.3 + i * 0.1, [line("M0 8V-14", "#5d4030", 4.5), circle(2, -r + 3, r * 0.8, "#0d0610", { opacity: 0.18 }), circle(0, -r, r * 0.8, k.ball(i % 2 ? "#6d9a58" : "#d59a4e"))]))),
        field("M-10 364V340Q60 322 130 346L140 364ZM410 364V326Q340 324 296 348L292 364Z", "#2f5f5c", 0.8),
        at(110, 118, {}, ride(1, 18, (t) => ({ x: -80 * (1 - land(t / 18)), y: 210 * (1 - land(Math.min(1, t / 13))) + Math.sin(t * 0.9) * 4 * calm(t, 18, 5), turn: Math.sin(t * 0.8) * 3.5 * calm(t, 18, 5), opacity: span(t, 0, 1) }), ...[
          line("M-13 32L-6 50M13 32L6 50", "#4a3320", 1), rect(-8, 49, 16, 12, k.linear([[0, "#c08a55"], [1, "#6d4526"]]), { rx: 2 }),
          path("M0 40C-16 30 -38 8 -38 -14A38 38 0 0 1 38 -14C38 8 16 30 0 40Z", "#0d0610", { opacity: 0.18, transform: "translate(4 7)" }), path("M0 40C-16 30 -38 8 -38 -14A38 38 0 0 1 38 -14C38 8 16 30 0 40Z", k.ball("#d2653d")),
          path("M0 40C-10 28 -23 8 -23 -14C-23 -34 -12 -51 0 -52C12 -51 23 -34 23 -14C23 8 10 28 0 40Z", k.linear([[0, "#fff6e0"], [1, "#e9c48f"]])), path("M0 40C-4 28 -9 8 -9 -14C-9 -34 -5 -51 0 -52C5 -51 9 -34 9 -14C9 8 4 28 0 40Z", k.linear([[0, "#e58a5c"], [1, "#b34f2c"]])),
        ])),
        birds([[308, 128, 16], [335, 152, 11]], "#1f3f46", 2.6, 15, [-260, 60]),
      ];
    },
  },

  // A sheet of paper becomes a boat and puts out.
  paperboat: {
    height: 340,
    draw: (k) => {
      const w = (y: number, hh: number, l: number, s: number, c: string, start: number, from: string) => { const fill = k.linear([[0, light(c, 0.32)], [0.35, c], [1, dark(c, 0.14)]]); return move("show", start, tide(start, 21, from.startsWith("-") ? -hh * 2.6 : hh * 2.6, l, (shift, rise, swell) => k.layer(waves(y + rise, hh * swell, l, s + shift, 346), fill, 5, 0.65))); };
      // The flag waves in the wind and hangs a little when it drops.
      const pennant = (fill: string) => play(1.8, 19, (t) => {
        const f = (x: number) => (x / 30) * 5 * Math.sin(t * 6.5 - x * 0.2) * calm(t, 19, 4);
        const y = (x: number, yy: number) => `${x} ${round(yy + f(x))}`;
        return path(`M0 0Q${y(12, -5)} ${y(24, 1)}T${y(34, 2)}L${y(30, 9)}L${y(36, 16)}Q${y(22, 18)} ${y(14, 13)}T0 14Z`, fill);
      });
      const fold = (d: string, stops: [string, string], dir: number[]) => path(d, k.linear([[0, stops[0]], [1, stops[1]]], dir), { stroke: "#ffffff", "stroke-width": 0.7 });
      return [
        k.sky(340, [[0, "#f3d27a", 0], [0.5, "#f8e0a0"], [1, "#fbeec8"]]),
        move("rise", 0.2, [k.glow(306, 92, 120, "#ffffff", 0.8), circle(306, 92, 34, k.radial([[0, "#ffffff"], [0.7, "#fff3cf"], [1, "#ffdf95"]]))], { "--y": "90px", "--for": "2.6s" }),
        ...[[24, 104, 96, 0.5, "-90px"], [212, 60, 74, 0.7, "80px"]].map(([x, y, s, t, from]) => at(+x, +y, {}, move("from drift", +t, k.sheet(cloud(+s), "#fffaf0", 4), { "--x": String(from), "--for": "3s" }))),
        w(224, 6, 96, 20, "#7fb7b4", 0.2, "-50px"),
        at(196, 250, {}, boat(1.3, 20, -280, ...[
          ellipse(0, 18, 104, 7, "#23484f", { opacity: 0.35 }),
          at(0, 0, {}, move("open", 1.2, [fold("M0 -132L-58 -20L0 -6Z", ["#ffffff", "#d9cba8"], [0, 0, 1, 1]), fold("M0 -132L58 -20L0 -6Z", ["#fffdf6", "#b9a67d"], [1, 0, 0, 1])])),
          at(0, 0, {}, move("stand", 0.9, [
            fold("M-112 -42L0 -14L-60 26Z", ["#ffffff", "#e6d9b8"], [0, 0, 1, 1]), fold("M112 -42L0 -14L60 26Z", ["#f2e7ca", "#c3b088"], [0, 0, 1, 1]), fold("M-60 26L0 -14L60 26Z", ["#fffefa", "#d6c69f"], [0, 0, 0, 1]),
            line("M-112 -42L-60 26M-86 -8L-30 6M112 -42L60 26", "#a8946a", 0.7, { opacity: 0.6 }),
          ])),
          line("M0 -130V-150", "#6d5426", 1.6), at(0, -150, {}, move("show", 1.8, pennant(k.linear([[0, "#d85a3c"], [1, "#9d3220"]])))),
        ])),
        w(262, 9, 118, 74, "#3f8f94", 0.35, "60px"), w(292, 9, 140, 16, "#22707a", 0.5, "-50px"), w(320, 8, 168, 90, "#16525d", 0.65, "50px"),
        birds([[86, 60, 16], [123, 84, 11]], "#3a3320", 2.4, 14, [-170, 50]),
      ];
    },
  },
};
