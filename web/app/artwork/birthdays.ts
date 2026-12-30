// The twelve birthday cards. Each drawing is listed from back to front; the
// second number of move() is the second in which that part comes in.
import {
  at, circle, cloud, dark, dice, type Drawing, ellipse, gleam, group, light, line, mix, move, path, play, range, rect, ride, ridge, round, waves,
} from "./kit";
import { birds, boat, calm, falling, flutter, land, meteor, smoke, soft, span, taper, tide, wings } from "./motion";

export const birthdays: Record<string, Drawing> = {
  // A black cake with foil, stacked tier by tier before its candles are lit.
  onyx: {
    height: 330,
    draw: (k) => {
      const foil = k.foil();
      const tier = (y: number, w: number, hh: number, start: number, band: number) =>
        move("drop", start, [
          path(`M${200 - w} ${y}V${y + hh}Q200 ${y + hh + 17} ${200 + w} ${y + hh}V${y}Z`, k.linear([[0, "#0b0c10"], [0.2, "#3b3e4a"], [0.34, "#1f2129"], [0.75, "#15161c"], [1, "#050608"]], [0, 0, 1, 0])),
          ellipse(200, y, w, w * 0.085, k.linear([[0, "#484c5a"], [1, "#23252e"]], [0, 0, 1, 1])),
          line(`M${200 - w} ${y}A${w} ${w * 0.085} 0 0 0 ${200 + w} ${y}`, foil, 2),
          ...(band === 0
            ? [line(range(9).map((i) => { const x = 200 - w + (i * 2 * w) / 9; return `M${round(x)} ${y + 3}q${round(w / 9)} 22 ${round((2 * w) / 9)} 0`; }).join(""), foil, 1.7),
               ...range(8).map((i) => circle(200 - w + ((i + 1) * 2 * w) / 9, y + 8, 2.6, k.ball("#e0b65e")))]
            : band === 1
              ? range(13).map((i) => path(`M${round(200 - w + ((i + 0.5) * 2 * w) / 13)} ${y + 13}l${round(w / 13)} ${hh / 2 - 6}l${round(-w / 13)} ${hh / 2 - 6}l${round(-w / 13)} ${-(hh / 2 - 6)}Z`, foil, { opacity: 0.92 }))
              : range(26).map((i) => circle(200 - w + ((i + 0.5) * 2 * w) / 26, y + hh + 1 + 7 * (1 - ((i - 12.5) / 13) ** 2), 3.6, k.ball("#e0b65e")))),
        ]);
      return [
        k.glow(200, 130, 210, "#e4bf79", 0.2),
        move("draw", 0.1, line(range(36).map((i) => { const a = Math.PI + (i * Math.PI) / 35; const r = i % 2 ? 176 : 156; return `M${round(200 + Math.cos(a) * 112)} ${round(150 + Math.sin(a) * 112)}L${round(200 + Math.cos(a) * r)} ${round(150 + Math.sin(a) * r)}`; }).join(""), foil, 1, { opacity: 0.6 })),
        ellipse(200, 312, 142, 11, "#000", { opacity: 0.55 }),
        move("rise", 0.2, [
          path("M176 294H224L236 314H164Z", foil),
          ellipse(200, 292, 134, 12, "#6b4a1a"),
          ellipse(200, 288, 134, 12, foil),
          ellipse(200, 287, 124, 9.5, "#1b1c22", { opacity: 0.35 }),
        ]),
        tier(222, 104, 58, 0.6, 0),
        tier(164, 74, 54, 1.05, 1),
        tier(116, 46, 44, 1.5, 2),
        ...range(5).map((i) => {
          const x = 172 + i * 14;
          const y = 116 + (i % 2 ? 2 : -1);
          return group(
            at(x, y, {}, move("stand", 2 + i * 0.08, [
              rect(-2.4, -36, 4.8, 36, k.linear([[0, "#a37731"], [0.4, "#ffeebd"], [1, "#a37731"]], [0, 0, 1, 0]), { rx: 1 }),
              line("M-2.4 -8L2.4 -13M-2.4 -18L2.4 -23M-2.4 -28L2.4 -33", "#7d5518", 1),
              line("M0 -36V-40", "#2a1c0a", 1.2),
            ])),
            at(x, y - 39, {}, k.flame(8, 3.2 + i * 0.6)),
          );
        }),
        taper(k, range(5).map((i): [number, number, number] => [3.2 + i * 0.6, 172 + i * 14, 77 + (i % 2 ? 2 : -1)]), "#c9a468"),
        ...[[70, 84, 9], [330, 70, 11], [52, 190, 6], [350, 178, 7], [112, 36, 6], [292, 28, 5]].map(([x, y, r], i) => at(x, y, {}, move("grow twinkle", 6 + i * 0.16, path(gleam(r), "#ffeec2")))),
      ];
    },
  },

  // A vine over the label: berries fill the grapes one by one.
  bordeaux: {
    height: 172,
    draw: (k) => {
      const vineLeaf = "M0 0C-8 -14 -26 -10 -30 -24C-42 -22 -46 -34 -40 -42C-34 -40 -30 -44 -30 -52C-20 -50 -16 -62 -2 -70C8 -60 16 -56 26 -52C26 -44 32 -42 40 -42C46 -32 40 -22 30 -24C26 -10 8 -14 0 0Z";
      const leaf = (x: number, y: number, turn: number, size: number, c: string, start: number) =>
        at(x, y, { turn, size }, move("grow sway", start, [
          k.sheet(vineLeaf, k.linear([[0, light(c, 0.3)], [1, dark(c, 0.22)]], [0, 0, 1, 1]), 3),
          line("M0 -2V-60M0 -14L-28 -32M0 -14L28 -32M0 -30L-20 -48M0 -30L18 -48", light(c, 0.5), 0.8, { opacity: 0.6 }),
        ]));
      const grapes = (x: number, y: number, rows: number[], start: number, seed: number) => {
        const d = dice(seed);
        let n = 0;
        // Heavy bunches in a light wind.
        return at(x, y, {}, ride(start, 20, (t) => ({ turn: Math.sin(t * 1.25 + seed) * 2.6 * calm(t, 20, 6) * span(t, 0, 4) }),
          line("M0 -16V4", "#7a5c39", 3),
          ...rows.flatMap((count, row) => range(count).map((i) => {
            const c = mix("#6d1f45", "#3a1440", d());
            const cx = (i - (count - 1) / 2) * 15 + d(-1.5, 1.5);
            const cy = 8 + row * 12.5 + d(-1.5, 1.5);
            return at(cx, cy, {}, move("grow", start + n++ * 0.045, [
              circle(0.5, 2.5, 9, "#0d0610", { opacity: 0.22 }),
              circle(0, 0, 9, k.ball(c)),
              ellipse(-3, -3.6, 2.6, 1.7, "#ffffff", { opacity: 0.55 }),
            ]));
          }))));
      };
      return [
        move("draw", 0.2, line("M-6 34C70 6 130 52 200 34S330 8 406 38", "#6b4c2e", 5.5)),
        move("draw", 0.2, line("M-6 32.5C70 4.5 130 50.5 200 32.5S330 6.5 406 36.5", "#a98258", 1.6)),
        move("draw", 0.9, line("M112 38c-4 22 16 26 14 38s-18 8 -12 -4s20 0 16 14M292 24c8 20 -10 26 -6 38s18 6 11 -5s-20 4 -13 16", "#93a05f", 1.7)),
        leaf(58, 24, 158, 0.95, "#7f9150", 0.7), leaf(150, 40, 200, 0.8, "#93a05f", 0.95), leaf(262, 24, 162, 0.86, "#a7893f", 1.1), leaf(350, 22, 200, 1, "#7f9150", 0.8),
        grapes(96, 48, [4, 5, 5, 4, 3, 2, 1], 1.2, 4),
        grapes(310, 40, [4, 5, 4, 4, 3, 1], 1.6, 9),
        grapes(204, 54, [3, 4, 4, 3, 2, 1], 1.4, 7),
        leaf(76, 40, 214, 0.66, "#a7893f", 1.5), leaf(212, 34, 150, 0.72, "#7f9150", 1.6), leaf(328, 28, 146, 0.66, "#93a05f", 1.7),
      ];
    },
  },

  // Two glasses are filled, lean together and ring.
  champagne: {
    height: 340,
    draw: (k) => {
      const d = dice(12);
      const glass = (x: number, turn: number, from: string, seed: number) => {
        const b = dice(seed);
        const side = from.startsWith("-") ? -1 : 1;
        const ring = 4.4;
        return at(x, 350, { turn }, ride(0.2, 12, (t) => ({
          x: side * (92 * (1 - land(span(t, 0, 2.4))) + 13 * (soft(span(t, 2.6, 3.7)) - span(t, 4.1, ring) ** 2) + (t > ring ? 5 * Math.exp(-2.4 * (t - ring)) * Math.sin((t - ring) * 6.5) : 0)),
          turn: side * (14 * (1 - land(span(t, 0, 2.4))) + 6 * (soft(span(t, 2.6, 3.7)) - span(t, 4.1, ring) ** 2) + (t > ring ? 2.6 * Math.exp(-1.9 * (t - ring)) * Math.sin((t - ring) * 6.5) : 0)),
          opacity: span(t, 0, 0.8),
        }), ...[
          ellipse(0, -14, 40, 6, "#5a4026", { opacity: 0.2 }),
          path("M-36 -18Q0 -30 36 -18Q0 -8 -36 -18Z", k.linear([[0, "#ffffff", 0.9], [0.5, "#d9c7a0", 0.55], [1, "#ffffff", 0.85]], [0, 0, 1, 0]), { stroke: "#b59a68", "stroke-width": 0.8 }),
          path("M-2.6 -22Q-3 -90 -5 -112H5Q3 -90 2.6 -22Z", k.linear([[0, "#b9a072"], [0.4, "#ffffff"], [1, "#c9b080"]], [0, 0, 1, 0])),
          path("M-29 -290C-36 -200 -30 -124 0 -110C30 -124 36 -200 29 -290Z", k.linear([[0, "#ffffff", 0.75], [0.35, "#fff8e6", 0.35], [1, "#e6d3a8", 0.55]], [0, 0, 1, 0]), { stroke: "#b99c66", "stroke-width": 1.1 }),
          at(0, -113, {}, ride(0.2, 12, (t) => ({ skew: t > ring ? side * 7 * Math.exp(-0.75 * (t - ring)) * Math.sin((t - ring) * 7) : 0 }), move("stand", 1, [
            path("M-31.6 -128C-31 -60 -26 -9 0 0C26 -9 31 -60 31.6 -128Z", k.linear([[0, "#c98d2c"], [0.25, "#f3cb6c"], [0.55, "#f9dd92"], [1, "#c08327"]], [0, 0, 1, 0]), { opacity: 0.94 }),
            path("M-31.6 -128Q0 -121 31.6 -128Q0 -138 -31.6 -128Z", "#fff3cf"),
          ]))),
          rising(range(22).map(() => [b(-20, 20), b(0.8, 2.1)])),
          move("show", 2.1, group(...range(11).map((i) => circle(-25 + i * 5, -241 + (i % 2) * 2.5, 3.2, "#fffaf0")))),
          line("M-23 -280C-28 -205 -23 -152 -13 -132", "#ffffff", 4, { opacity: 0.75 }),
          line("M22 -276C25 -230 24 -190 20 -166", "#ffffff", 1.5, { opacity: 0.6 }),
          ellipse(0, -290, 29, 3.6, "none", { stroke: "#a98a50", "stroke-width": 1 }),
        ]));
      };
      // Pearls rise in strings and vanish at the surface.
      function rising(pearls: number[][]) {
        return play(1.8, 22, (t) => group(...pearls.map(([x, r], i) => {
          const p = (((i / 22 - (22 - t) * (0.13 + (i % 4) * 0.025)) % 1) + 1) % 1;
          return circle(x! * (0.4 + p * 0.6), -126 - p * 108, r! * (0.7 + p * 0.5), "#fffbe8", { opacity: round(0.85 * span(t, i * 0.05, i * 0.05 + 0.5) * Math.min(1, (1 - p) * 12)) });
        })));
      }
      return [
        k.glow(200, 110, 190, "#ffffff", 0.75),
        ...range(26).map((i) => {
          const r = d(2, 11);
          return at(d(6, 394), d(6, 320), {}, move("rise bob", 1.2 + i * 0.07, [
            circle(0, 0, r, k.radial([[0, "#ffffff", 0.05], [0.75, "#e3c27c", 0.18], [1, "#b98a37", 0.55]])),
            circle(-r * 0.35, -r * 0.35, r * 0.2, "#ffffff", { opacity: 0.9 }),
          ]));
        }),
        glass(133, 12, "-90px", 3),
        glass(267, -12, "90px", 8),
        at(200, 72, {}, move("burst", 0.2 + 4.4 / 1.55, [
          k.glow(0, 0, 60, "#ffe29a", 0.8),
          line(range(12).map((i) => { const a = (i * Math.PI) / 6; const l = i % 2 ? 24 : 36; return `M${round(Math.cos(a) * 13)} ${round(Math.sin(a) * 13)}L${round(Math.cos(a) * l)} ${round(Math.sin(a) * l)}`; }).join(""), "#c0912f", 1.8),
        ])),
      ];
    },
  },

  // Foil balloons rise in front of the stone.
  marble: {
    height: 330,
    draw: (k) => {
      const balloon = (x: number, y: number, r: number, stops: string[], start: number, turn: number) =>
        group(
          move("draw", start + 0.7, line(`M${x} ${y + r * 1.2}C${x - 14} ${y + r + 70} ${x + 18} ${y + r + 110} 200 330`, "#a48143", 1.1)),
          at(x, y, { turn }, move("from bob", start, [
            path(`M0 ${r * 1.18}C${-r * 0.55} ${r * 0.98} ${-r} ${r * 0.45} ${-r} ${-r * 0.1}A${r} ${r} 0 0 1 ${r} ${-r * 0.1}C${r} ${r * 0.45} ${r * 0.55} ${r * 0.98} 0 ${r * 1.18}Z`, "#2d2a2e", { opacity: 0.16, transform: "translate(5 9)" }),
            path(`M0 ${r * 1.18}C${-r * 0.55} ${r * 0.98} ${-r} ${r * 0.45} ${-r} ${-r * 0.1}A${r} ${r} 0 0 1 ${r} ${-r * 0.1}C${r} ${r * 0.45} ${r * 0.55} ${r * 0.98} 0 ${r * 1.18}Z`, k.radial([[0, stops[0]], [0.25, stops[1]], [0.65, stops[2]], [0.88, stops[3]], [1, stops[2]]], 0.36, 0.28, 0.78)),
            path(`M-5 ${r * 1.28}L0 ${r * 1.14}L5 ${r * 1.28}Z`, stops[3]),
            path(`M${-r * 0.66} ${-r * 0.2}C${-r * 0.62} ${-r * 0.62} ${-r * 0.34} ${-r * 0.82} ${-r * 0.1} ${-r * 0.84}C${-r * 0.4} ${-r * 0.66} ${-r * 0.52} ${-r * 0.44} ${-r * 0.66} ${-r * 0.2}Z`, "#ffffff", { opacity: 0.8 }),
            line(`M${r * 0.72} ${r * 0.1}C${r * 0.62} ${r * 0.52} ${r * 0.4} ${r * 0.78} ${r * 0.2} ${r * 0.92}`, "#ffffff", 1.6, { opacity: 0.5 }),
          ], { "--y": "150px", "--r": "7deg" })),
        );
      const gold = ["#fff9e2", "#f4d791", "#c9974a", "#7e5620"];
      const pale = ["#ffffff", "#f3eee5", "#d3c9ba", "#94897b"];
      const ink = ["#c5c1c8", "#5b565f", "#2d2a31", "#121014"];
      return [
        balloon(118, 96, 42, pale, 0.5, -8), balloon(286, 86, 40, ink, 0.7, 8), balloon(330, 172, 32, gold, 1, 13), balloon(72, 188, 31, ink, 1.1, -14),
        balloon(160, 184, 38, gold, 0.9, -5), balloon(246, 178, 40, pale, 1.2, 6), balloon(202, 88, 53, gold, 0.3, 0),
        move("grow", 2.2, at(200, 322, {}, path("M0 0C-22 -20 -44 -14 -40 -2C-36 8 -14 6 0 0C22 -20 44 -14 40 -2C36 8 14 6 0 0Z", k.foil()), circle(0, 0, 4.5, "#8f6426"))),
        ...[[40, 60, 8], [362, 40, 10], [30, 270, 6], [372, 262, 7], [238, 26, 5]].map(([x, y, r], i) => at(x, y, {}, move("grow twinkle", 2.3 + i * 0.12, path(gleam(r), k.foil())))),
      ];
    },
  },

  // The shell opens; light falls on the pearl.
  pearl: {
    height: 330,
    draw: (k) => {
      const ribs = 13;
      return [
        k.glow(200, 190, 210, "#ffffff", 0.9),
        at(200, 268, {}, ...range(ribs).map((i) => i % 2 ? (i - 1) / 2 : ribs - 1 - i / 2).sort((a, b) => Math.abs(b - 6) - Math.abs(a - 6)).map((i) => {
          const turn = (i - 6) * 13;
          const l = 214 - Math.abs(i - 6) * 9;
          return at(0, 0, { turn }, move("open", 0.4 + Math.abs(i - 6) * 0.13, [
            path(`M0 0C-14 ${-l * 0.4} -33 ${-l * 0.75} -26 ${-l * 0.94}Q0 ${-l * 1.08} 26 ${-l * 0.94}C33 ${-l * 0.75} 14 ${-l * 0.4} 0 0Z`, "#7d4e2c", { opacity: 0.2, transform: "translate(0 5)" }),
            path(`M0 0C-14 ${-l * 0.4} -33 ${-l * 0.75} -26 ${-l * 0.94}Q0 ${-l * 1.08} 26 ${-l * 0.94}C33 ${-l * 0.75} 14 ${-l * 0.4} 0 0Z`, k.linear([[0, "#fffaf0"], [0.3, "#fbe1c8"], [0.6, "#f6cdb2"], [0.8, "#f9e6d2"], [1, "#dba27c"]]), { stroke: "#c08f68", "stroke-width": 0.7 }),
            line(`M-10 ${-l * 0.45}C-17 ${-l * 0.7} -17 ${-l * 0.85} -14 ${-l * 0.95}M10 ${-l * 0.45}C17 ${-l * 0.7} 17 ${-l * 0.85} 14 ${-l * 0.95}`, "#ffffff", 1.3, { opacity: 0.75 }),
            line(`M-19 ${-l * 0.62}Q0 ${-l * 0.69} 19 ${-l * 0.62}M-25 ${-l * 0.8}Q0 ${-l * 0.88} 25 ${-l * 0.8}`, "#c98d6a", 0.8, { opacity: 0.45 }),
          ]));
        })),
        move("rise", 0.1, [
          path("M88 262Q200 196 312 262C296 312 246 330 200 330S104 312 88 262Z", "#7d4e2c", { opacity: 0.18, transform: "translate(0 7)" }),
          path("M88 262Q200 196 312 262C296 312 246 330 200 330S104 312 88 262Z", k.linear([[0, "#fff4e6"], [0.35, "#f3c9ab"], [1, "#c98c66"]]), { stroke: "#c08f68", "stroke-width": 0.8 }),
          ellipse(200, 252, 92, 20, k.radial([[0, "#a96a4a", 0.65], [1, "#e9bd9c", 0.1]])),
          line(range(9).map((i) => `M${200 + (i - 4) * 12} 274Q${200 + (i - 4) * 19} 300 ${200 + (i - 4) * 23} 322`).join(""), "#b67850", 0.9, { opacity: 0.5 }),
        ]),
        at(200, 226, {}, move("grow beat", 1.7, [
          ellipse(3, 26, 27, 6, "#7d4e2c", { opacity: 0.35 }),
          circle(0, 0, 29, k.radial([[0, "#ffffff"], [0.2, "#fffaf4"], [0.5, "#f1e4e2"], [0.74, "#d5c3cb"], [0.88, "#b9a3ad"], [1, "#e6d1c6"]], 0.36, 0.3, 0.74)),
          ellipse(-10, -12, 7, 4.6, "#ffffff", { transform: "rotate(-35 -10 -12)" }),
        ])),
        at(200, 226, {}, move("flash", 2.3, [path(gleam(46), "#ffffff", { opacity: 0.85, transform: "translate(-12 -14)" })])),
        ...[[46, 300, 12], [76, 318, 7], [352, 304, 10], [328, 320, 6], [372, 322, 5], [26, 324, 6]].map(([x, y, r], i) => at(x, y, {}, move("grow", 1.9 + i * 0.08, circle(0, 0, r, k.radial([[0, "#ffffff"], [0.6, "#f0dfd6"], [1, "#c9a99a"]], 0.36, 0.3, 0.74))))),
      ];
    },
  },

  // A ginkgo branch in front of a gold disc puts out its leaves.
  jade: {
    height: 330,
    draw: (k) => {
      const foil = k.foil();
      const fan = "M0 0Q-1 -13 -3 -20C-22 -26 -42 -38 -46 -56C-40 -70 -20 -76 -5 -72L0 -56L5 -72C20 -76 40 -70 46 -56C42 -38 22 -26 3 -20Q1 -13 0 0Z";
      const leaf = (x: number, y: number, turn: number, size: number, tone: number, start: number) => {
        const c = ["#1f7a68", "#2f9a80", "#0f5a4f"][tone] ?? "";
        return at(x, y, { turn, size }, move("hang", start, [
          path(fan, "#001512", { opacity: 0.35, transform: "translate(2 6)" }),
          path(fan, tone === 3 ? foil : k.linear([[0, light(c, 0.35)], [1, dark(c, 0.25)]], [0, 0, 1, 1])),
          line(range(11).map((i) => `M${round((i - 5) * 0.5)} -19Q${round((i - 5) * 4)} -44 ${round((i - 5) * 8.2)} ${round(-69 + (i - 5) ** 2 * 0.55)}`).join(""), tone === 3 ? "#7a5418" : light(c, 0.45), 0.7, { opacity: 0.6 }),
        ]));
      };
      const branch = "M412 28C360 40 330 34 290 58S210 84 176 74S120 78 92 98M290 58C276 84 280 104 262 128M212 78C206 60 190 50 176 44";
      return [
        move("grow", 0.1, at(246, 150, {}, circle(3, 6, 104, "#001512", { opacity: 0.35 }), circle(0, 0, 104, foil), circle(0, 0, 97, "none", { stroke: "#7a5418", "stroke-width": 0.8, opacity: 0.7 }))),
        move("draw", 0.4, line(branch, "#2b1c12", 8)),
        move("draw", 0.45, line(branch, "#6d4c33", 4)),
        move("draw", 0.5, line(branch, "#a07a55", 1.2)),
        leaf(350, 38, 168, 1.02, 0, 1), leaf(318, 44, 205, 0.86, 1, 1.15), leaf(372, 34, 140, 0.9, 2, 1.05), leaf(290, 60, 150, 0.8, 1, 1.3),
        leaf(262, 128, 196, 1.08, 0, 1.5), leaf(268, 116, 128, 0.78, 3, 1.6), leaf(276, 94, 240, 0.72, 2, 1.45), leaf(240, 76, 172, 0.86, 2, 1.55),
        leaf(212, 78, 208, 0.9, 1, 1.7), leaf(176, 44, -34, 0.7, 0, 1.8), leaf(180, 74, 160, 0.92, 0, 1.85), leaf(140, 78, 205, 0.74, 3, 2), leaf(94, 97, 232, 0.86, 1, 2.1), leaf(96, 96, 170, 0.62, 2, 2.15),
        ...[[70, 226, 60, 0.62], [146, 286, 200, 0.52]].map(([x, y, r, s], i) => at(x, y, { turn: r, size: s }, at(0, 0, { turn: -r }, falling(2.8 + i * 1.6, 6.5, 70, 190, 150, at(0, 0, { turn: r }, path(fan, "#001512", { opacity: 0.3, transform: "translate(2 6)" }), path(fan, foil)))))),
      ];
    },
  },

  // Roses climb, bud and open.
  rose: {
    height: 300,
    draw: (k) => {
      const flowers: [number, number, number, string, number][] = [
        [44, 140, 32, "#c8374f", 1.3], [118, 84, 38, "#e27f8c", 1], [200, 152, 46, "#b72a45", 1.5], [288, 92, 40, "#eda3a6", 1.15], [360, 150, 34, "#cf4a60", 1.4],
      ];
      return [
        k.glow(200, 160, 200, "#ffffff", 0.6),
        ...flowers.map(([x, y], i) => move("draw", 0.1 + i * 0.1, line(`M${x + (i % 2 ? 26 : -18)} 306C${x + (i % 2 ? 34 : -30)} 240 ${x + 6} 200 ${x} ${y}`, "#4f6b45", 3.6))),
        ...flowers.flatMap(([x, y], i) => [[0.3, -28, 0], [0.55, 208, 1], [0.75, -40, 0], [0.86, 216, 1]].map(([t, turn], n) => {
          const yy = 300 - (300 - y) * (1 - t);
          return at(x + (i % 2 ? 1 : -1) * 22 * t, yy, { turn }, move("grow sway", 0.6 + i * 0.1 + n * 0.12, k.leaf(42, 15, n % 2 ? "#5f8055" : "#46683f")));
        })),
        ...[[82, 200, "#e27f8c"], [246, 214, "#c8374f"], [330, 216, "#e27f8c"], [160, 230, "#eda3a6"]].map(([x, y, c], i) => group(
          move("draw", 0.7, line(`M${+x + 8} 304Q${+x + 10} ${+y + 40} ${x} ${y}`, "#5f8055", 2.4)),
          at(+x, +y, {}, move("grow sway", 1.6 + i * 0.1, [path("M0 6C-14 2 -13 -20 0 -30C13 -20 14 2 0 6Z", k.linear([[0, light(String(c), 0.3)], [1, dark(String(c), 0.3)]])), path("M0 7C-12 4 -14 -6 -13 -13Q-4 -8 0 -16Q4 -8 13 -13C14 -6 12 4 0 7Z", "#5f8055")])),
        )),
        ...flowers.map(([x, y, r, c, t]) => at(x, y, {}, k.rose(r, c, t))),
        at(232, 44, { turn: 14 }, flutter(3, 9, [190, -60], wings(3, 13, 11, ...[
          path("M0 0C-10 -26 -36 -24 -32 -6C-30 4 -14 6 0 0C-14 6 -20 20 -8 20C-2 18 0 8 0 0C10 -26 36 -24 32 -6C30 4 14 6 0 0C14 6 20 20 8 20C2 18 0 8 0 0Z", k.linear([[0, "#ffe3a8"], [1, "#d98c4a"]]), { stroke: "#8a4a2a", "stroke-width": 0.8 }),
          line("M0 -4V14M0 -4Q-4 -14 -8 -15M0 -4Q4 -14 8 -15", "#5d2f22", 1.5),
        ]))),
      ];
    },
  },

  // The moon comes up behind the clouds and a balloon drifts past.
  night: {
    height: 350,
    draw: (k) => {
      const c = (x: number, y: number, w: number, fill: string, start: number, from: string, flip = false) =>
        at(x, y, { flip }, move("from drift", start, k.sheet(cloud(w), k.linear([[0, light(fill, 0.22)], [1, fill]]), 5), { "--x": from }));
      return [
        k.sky(350, [[0, "#141735"], [0.6, "#2b2f5e"], [1, "#282b4b"]]),
        k.dust(90, [0, 0, 400, 250], "#ffeccb", 7, 1.4),
        move("rise", 0.2, [
          k.glow(262, 128, 190, "#ffdf9f", 0.5),
          circle(262, 128, 82, k.radial([[0, "#fffaf0"], [0.5, "#ffe6b0"], [0.85, "#f0c27a"], [1, "#d79d55"]], 0.4, 0.36, 0.7)),
          ...[[232, 104, 15], [290, 96, 10], [276, 148, 19], [230, 156, 9], [304, 134, 7], [252, 76, 7], [216, 128, 6]].map(([x, y, r]) => group(circle(x, y, r, "#d9a45d", { opacity: 0.34 }), circle(x + 1.5, y + 2, r * 0.86, "#ffe9bd", { opacity: 0.5 }))),
        ]),
        ...[[48, 92, 13], [104, 54, 9], [150, 126, 10], [366, 66, 9], [24, 170, 7]].map(([x, y, r], i) => at(x, 0, {}, move("drop sway", 0.7 + i * 0.14, [line(`M0 0V${y - r}`, "#ffeccb", 0.7, { opacity: 0.55 }), at(0, y, {}, path(gleam(r * 1.5), k.foil()))]))),
        meteor(3.4, 330, 40), meteor(8, 200, 24),
        c(180, 232, 210, "#4a4f86", 0.5, "90px"),
        at(118, 168, {}, ride(0.9, 17, (t) => ({ x: -96 * (1 - land(t / 17)), y: 200 * (1 - land(t / 13 > 1 ? 1 : t / 13)) + Math.sin(t * 0.9) * 4 * calm(t, 17, 5), turn: Math.sin(t * 0.8) * 3.5 * calm(t, 17, 5), opacity: span(t, 0, 1) }), ...[
          line("M-15 26L-7 47M15 26L7 47M0 30V47", "#ffe3b5", 0.9),
          rect(-9, 46, 18, 13, k.linear([[0, "#b97c45"], [1, "#6d4122"]]), { rx: 2.5 }),
          line("M-9 50H9M-9 54H9", "#e2b27a", 0.8),
          path("M0 34C-14 26 -34 6 -34 -14A34 34 0 0 1 34 -14C34 6 14 26 0 34Z", "#0b0d24", { opacity: 0.3, transform: "translate(3 6)" }),
          path("M0 34C-14 26 -34 6 -34 -14A34 34 0 0 1 34 -14C34 6 14 26 0 34Z", k.ball("#c3514c")),
          path("M0 34C-7 24 -13 6 -13 -14C-13 -34 -6 -47 0 -48C6 -47 13 -34 13 -14C13 6 7 24 0 34Z", k.linear([[0, "#fff2d2"], [1, "#e0a95c"]])),
          path("M0 34C-14 26 -34 6 -34 -14H-26C-25 6 -10 26 0 34ZM0 34C14 26 34 6 34 -14H26C25 6 10 26 0 34Z", "#e9b867", { opacity: 0.8 }),
          line("M-33 -8Q0 4 33 -8", "#ffeccb", 1.5),
        ])),
        c(-30, 288, 230, "#3d4277", 0.6, "-110px"),
        c(410, 296, 260, "#343966", 0.7, "110px", true),
        c(60, 334, 300, "#2f3462", 0.8, "-60px"),
        k.hem(350),
      ];
    },
  },

  // Sage grows up the edge and flowers.
  sage: {
    height: 640,
    width: 150,
    draw: (k) => [
      move("draw", 0.1, line("M96 650C84 560 104 470 90 380S104 230 92 130", "#7fa08a", 3)),
      move("draw", 0.2, line("M54 650C40 540 70 440 52 330S66 160 58 54", "#4c7253", 4)),
      ...range(9).map((i) => at(92 + (i % 2 ? 3 : -2), 600 - i * 52, { turn: i % 2 ? -32 : -148, size: 1 - i * 0.05 }, move("grow sway", 0.5 + i * 0.12, k.leaf(46, 13, i % 3 ? "#9dbb9f" : "#86a98c")))),
      ...range(9).map((i) => at(55 + (i % 2 ? 4 : -3), 590 - i * 44, { turn: i % 2 ? -38 : -142, size: 1.18 - i * 0.05 }, move("grow sway", 0.6 + i * 0.12, k.leaf(62, 18, ["#5f8762", "#7ba07c", "#4c7253"][i % 3])))),
      ...range(8).flatMap((i) => [-1, 1].map((s) => at(58, 206 - i * 20, { turn: s * (62 - i * 3), size: 1 - i * 0.07 }, move("open", 1.8 + i * 0.13, [
        path("M0 0C-4 -7 -7 -13 -5 -21Q0 -26 5 -21C7 -13 4 -7 0 0Z", k.linear([[0, "#c9b8ec"], [1, "#6d58a8"]])),
        path("M0 -13C-5 -17 -8 -25 -2 -28Q0 -24 2 -28C8 -25 5 -17 0 -13Z", "#a893dc"),
        path("M0 0C-4 -2 -5 -7 -3 -10H3C5 -7 4 -2 0 0Z", "#4c7253"),
      ])))),
      ...range(5).flatMap((i) => [-1, 1].map((s) => at(92, 188 - i * 13, { turn: s * (55 - i * 5), size: 0.72 - i * 0.06 }, move("open", 2.2 + i * 0.12, path("M0 0C-4 -7 -7 -13 -5 -21Q0 -26 5 -21C7 -13 4 -7 0 0Z", k.linear([[0, "#d9ccf4"], [1, "#8d79c4"]])))))),
      // The bee calls at both lavenders before it stays.
      at(114, 100, { turn: -24 }, ride(3, 13, (t) => {
        const stops = [[-140, 260], [-38, 96], [-38, 96], [-6, 14], [-6, 14], [0, 0]];
        const n = Math.min(4, Math.floor((t / 13) * 5));
        const p = soft((t / 13) * 5 - n);
        const [a, b] = [stops[n]!, stops[n + 1]!];
        const live = calm(t, 13, 1.5);
        return { x: a[0]! + (b[0]! - a[0]!) * p + Math.sin(t * 6) * 4 * live, y: a[1]! + (b[1]! - a[1]!) * p + Math.cos(t * 7.3) * 4 * live, turn: Math.sin(t * 3) * 9 * live, opacity: span(t, 0, 0.5) };
      }, ...[
        play(3, 14, (t) => { const beat = Math.sin(t * 46) * 2.4 * calm(t, 14, 0.8); return group(ellipse(-7, -9, 9, 5.5 + beat, "#ffffff", { opacity: 0.75, transform: "rotate(35 -7 -9)" }), ellipse(5, -10, 9, 5.5 + beat, "#ffffff", { opacity: 0.75, transform: "rotate(-30 5 -10)" })); }),
        ellipse(0, 0, 11, 7, k.ball("#e9b23f")), line("M-3 -6.5V6.500M3 -6.5V6.500", "#3b2a14", 2.8), circle(11, -1, 4, "#3b2a14"),
      ])),
    ],
  },

  // Sunrise over the ridges; the hut puts its light on.
  alpine: {
    height: 340,
    draw: (k) => {
      const peak = (d: string, snow: string, base: string, start: number, lift = 5) => move("rise", start, [k.layer(d, k.linear([[0, light(base, 0.3)], [1, base]]), lift), path(snow, k.linear([[0, "#ffffff"], [1, "#ffe0cc"]]))]);
      return [
        k.sky(340, [[0, "#ebf1f0", 0], [0.3, "#fbe3d0"], [0.55, "#f7bb93"], [1, "#e88a62"]]),
        move("rise", 0.3, [k.glow(276, 116, 170, "#ffd08a", 0.9), circle(276, 116, 36, k.radial([[0, "#fffbe8"], [0.7, "#ffd98f"], [1, "#fbb266"]]))], { "--y": "120px", "--for": "2.8s" }),
        peak("M-10 176L38 128L70 150L118 96L160 148L204 116L250 160L304 112L352 156L410 118V344H-10Z", "M118 96L98 118L110 116L118 126L128 116L138 121ZM304 112L286 129L298 128L306 136L314 128L324 131Z", "#a9b9cb", 0.1),
        peak("M-10 222L44 168L78 196L150 98L206 172L238 150L300 206L352 160L410 208V344H-10Z", "M150 98L122 136L136 131L146 147L156 131L166 143L180 137ZM352 160L334 176L346 175L353 184L362 174L372 178Z", "#6f8fa8", 0.3),
        move("rise", 0.45, path("M150 98L206 172L238 150L300 206V344H186L176 210L162 160Z", "#365874", { opacity: 0.34 })),
        move("show", 1, path(ridge([[-10, 226], [80, 212], [190, 232], [300, 214], [410, 230]], 270), "#ffe9da", { opacity: 0.42 })),
        move("rise", 0.55, k.layer(ridge([[-10, 236], [70, 214], [160, 246], [270, 220], [410, 250]], 344), k.linear([[0, "#4f7d86"], [1, "#345e6c"]]))),
        move("rise", 0.75, k.layer(ridge([[-10, 282], [90, 250], [200, 280], [310, 256], [410, 276]], 344), k.linear([[0, "#2f5c68"], [1, "#193e51"]]))),
        ...range(15).map((i) => { const x = [14, 34, 52, 74, 96, 268, 288, 306, 324, 344, 362, 384, 118, 250, 398][i]; const y = [276, 270, 266, 262, 262, 274, 270, 268, 268, 272, 276, 280, 266, 280, 284][i]; return at(x, y, {}, move("stand", 1 + i * 0.06, k.pine(28 + ((i * 7) % 5) * 6, "#214e57"))); }),
        at(182, 276, {}, move("rise", 1.3, [
          path("M-22 -18H22V6H-22Z", k.linear([[0, "#8a5a38"], [1, "#57351f"]])), line("M-22 -12H22M-22 -6H22M-22 0H22", "#3d2414", 0.8, { opacity: 0.6 }),
          path("M-28 -16L0 -40L28 -16L24 -12L0 -32L-24 -12Z", "#ffffff"), rect(12, -40, 6, 14, "#57351f"), rect(-4, -10, 9, 16, "#3d2414"),
        ])),
        at(182, 276, {}, move("lit", 2.4, [k.glow(-12, -8, 34, "#ffc45c", 0.8), rect(-17, -13, 9, 9, "#ffe08a"), rect(9, -13, 8, 9, "#ffe08a")])),
        at(197, 236, {}, smoke(2.8, 17, 4.6)),
        move("rise", 0.95, k.layer(ridge([[-10, 318], [120, 296], [250, 318], [410, 298]], 344), "#122f40")),
        birds([[110, 76, 14], [142, 92, 10], [83, 98, 9]], "#193e51", 2.4, 14, [-150, 60]),
      ];
    },
  },

  // Tide comes in, the lighthouse starts to turn.
  sea: {
    height: 340,
    draw: (k) => {
      const w = (y: number, hh: number, l: number, s: number, c: string, start: number, from: string) =>
        { const fill = k.linear([[0, light(c, 0.24)], [0.3, c]]); return move("show", start, tide(start, 21, from.startsWith("-") ? -hh * 2.6 : hh * 2.6, l, (shift, rise, swell) => k.layer(waves(y + rise, hh * swell, l, s + shift, 346), fill, 4, 0.6))); };
      return [
        k.sky(340, [[0, "#fff1d9", 0], [0.35, "#ffe2b8"], [0.62, "#fbb98a"], [1, "#f29a72"]]),
        move("rise", 0.2, [k.glow(128, 190, 150, "#ffcf7d", 0.9), circle(128, 190, 46, k.radial([[0, "#fffbe6"], [0.65, "#ffd384"], [1, "#f99f58"]]))], { "--y": "110px", "--for": "2.6s" }),
        ...[[20, 116, 96, 0.4, "-80px"], [250, 86, 120, 0.6, "90px"], [118, 66, 66, 0.8, "-60px"]].map(([x, y, s, t, from]) => at(+x, +y, {}, move("from drift", +t, k.sheet(cloud(+s), "#fff7ea", 4), { "--x": String(from) }))),
        w(208, 5, 86, 20, "#8fcac3", 0.2, "-40px"),
        at(176, 220, {}, boat(1.1, 19, -210, ...[
          path("M-30 0H34L24 14H-20Z", k.linear([[0, "#b3472f"], [1, "#74261a"]])), line("M2 0V-62", "#6b4a2c", 2.2),
          path("M5 -60Q36 -34 34 -6H5Z", k.linear([[0, "#ffffff"], [1, "#e6d2b4"]], [0, 0, 1, 0])), path("M-1 -52Q-22 -28 -23 -6H-1Z", k.linear([[0, "#fff4de"], [1, "#d9bd95"]], [1, 0, 0, 0])),
          path("M2 -62L14 -58L2 -54Z", "#b3472f"),
        ])),
        w(232, 6, 104, 70, "#4fa5a6", 0.35, "50px"),
        move("rise", 0.5, k.sheet("M410 344H252C258 316 280 322 286 296C292 272 312 280 320 262C336 250 360 256 376 246L410 238Z", k.linear([[0, "#8b7a6b"], [0.4, "#5f5349"], [1, "#37302d"]]), 5)),
        move("rise", 0.55, path("M320 262C336 250 360 256 376 246L410 238V252C380 256 350 266 324 268Z", "#7ba06a")),
        at(346, 254, {}, move("stand", 1, [
          path("M-15 0L-10 -96H10L15 0Z", "#0d0610", { opacity: 0.2, transform: "translate(5 3)" }),
          path("M-15 0L-10 -96H10L15 0Z", k.linear([[0, "#d8cbb8"], [0.35, "#ffffff"], [1, "#b8a893"]], [0, 0, 1, 0])),
          path("M-13.7 -24L-12.4 -48H12.400L13.700 -24ZM-11.2 -72L-10 -96H10L11.200 -72Z", k.linear([[0, "#8e2c22"], [0.35, "#dd5a45"], [1, "#7c241b"]], [0, 0, 1, 0])),
          rect(-14, -100, 28, 4.5, "#2b3338"), rect(-8, -115, 16, 15, "#ffe9a8", { stroke: "#2b3338", "stroke-width": 1.5 }), path("M-11 -115Q0 -130 11 -115Z", "#7c241b"), rect(-3, -14, 7, 14, "#4a2e22", { rx: 3 }),
        ])),
        at(346, 146, {}, move("lit", 2.6, [ride(2.6, 18, (t) => ({ sx: Math.cos(2 * Math.PI * 4 * (1 - t / 18) ** 1.3) }), path("M0 0L-370 -66V30Z", k.linear([[0, "#fff3c0", 0], [1, "#fff3c0", 0.75]], [0, 0, 1, 0]))), k.glow(0, 0, 40, "#fff0b0", 0.95)])),
        w(262, 8, 122, 14, "#25868d", 0.5, "-60px"), w(290, 9, 146, 88, "#15747c", 0.65, "70px"), w(316, 8, 166, 30, "#0c4f5a", 0.8, "-50px"),
        birds([[244, 52, 16], [287, 74, 11]], "#114953", 2.2, 14, [170, 60]),
      ];
    },
  },

  // Foil fans open below a stepped arch.
  deco: {
    height: 330,
    draw: (k) => {
      const foil = k.foil();
      return [
        k.glow(200, 250, 230, "#d8b576", 0.24),
        ...range(5).flatMap((i) => [-1, 1].map((s) => {
          const x = 200 + s * (188 - i * 17);
          const top = 24 + i * 34;
          return at(x, 284, {}, move("stand", 0.2 + i * 0.13, [
            rect(-7, top - 284, 14, 284 - top, "#0a0b09", { opacity: 0.4, transform: "translate(3 4)" }),
            rect(-7, top - 284, 14, 284 - top, k.linear([[0, "#45473d"], [1, "#22241f"]], [0, 0, 1, 0]), { stroke: foil, "stroke-width": 1 }),
            line(`M0 ${top - 276}V-6`, foil, 2.2), path(`M-7 ${top - 284}L0 ${top - 296}L7 ${top - 284}Z`, foil),
          ]));
        })),
        ...[[178, 9, "#2a2c26", 0.7], [134, 7, "#3b3d33", 1.05], [92, 5, "#d8b576", 1.4]].map(([r, n, c, t]) => at(200, 268, {}, ...range(+n * 2 - 1).map((i) => {
          const turn = ((i - (+n - 1)) * 84) / (+n - 1);
          const l = +r;
          const w = l * 0.17;
          const d = `M0 0C${-w * 0.5} ${-l * 0.5} ${-w} ${-l * 0.76} ${-w} ${-l * 0.87}A${w} ${w} 0 0 1 ${w} ${-l * 0.87}C${w} ${-l * 0.76} ${w * 0.5} ${-l * 0.5} 0 0Z`;
          return at(0, 0, { turn }, move("open", +t + Math.abs(i - (+n - 1)) * 0.07, [
            path(d, "#000", { opacity: 0.3, transform: "translate(0 5)" }),
            path(d, c === "#d8b576" ? foil : k.linear([[0, light(String(c), 0.2)], [1, dark(String(c), 0.4)]]), { stroke: c === "#d8b576" ? "#20221e" : foil, "stroke-width": 1.3 }),
            line(`M0 ${-l * 0.32}V${-l * 0.9}M${-w * 0.4} ${-l * 0.6}V${-l * 0.86}M${w * 0.4} ${-l * 0.6}V${-l * 0.86}`, c === "#d8b576" ? "#5a4116" : foil, 0.9),
            ...(c === "#d8b576" ? [] : [circle(0, -l * 0.94, 3, foil)]),
          ]));
        }))),
        move("show", 0.3, [rect(-2, 268, 404, 24, "#20221e"), rect(-2, 268, 404, 2.5, foil), rect(-2, 274, 404, 1, foil), rect(-2, 288, 404, 1, foil)]),
        at(200, 270, {}, move("grow beat", 1.9, [path("M0 -34L34 0L0 34L-34 0Z", "#000", { opacity: 0.4, transform: "translate(0 5)" }), path("M0 -34L34 0L0 34L-34 0Z", "#20221e", { stroke: foil, "stroke-width": 2 }), path("M0 -23L23 0L0 23L-23 0Z", foil), path("M0 -23L8 0L0 23L-8 0Z", "#fff6d8", { opacity: 0.6 })])),
        at(200, 270, {}, move("flash", 2.5, path(gleam(40), "#fff6d8"))),
      ];
    },
  },
};
