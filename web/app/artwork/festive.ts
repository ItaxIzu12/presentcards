// Christmas Eve, Christmas and the turn of the year.
import {
  at, circle, dark, dice, type Drawing, type El, ellipse, gleam, group, type Kit, light, line, move, path, range, rect, ride, ridge, round, star,
} from "./kit";
import { birds, boat, calm, pendulum, rocket, smoke, snowfall, soft, span, sparks, taper } from "./motion";

/** A house of the snowed-in village; its windows light up later. */
function house(k: Kit, x: number, y: number, w: number, hh: number, color: string, start: number, lamp: number, tower = false): El[] {
  const roof = tower ? hh * 0.75 : w * 0.56;
  const windows = tower ? [[-w * 0.14, -hh * 0.72]] : hh > 50 ? [[-w * 0.3, -hh * 0.78], [w * 0.08, -hh * 0.78], [-w * 0.3, -hh * 0.4]] : [[-w * 0.3, -hh * 0.62], [w * 0.08, -hh * 0.62]];
  const s = w * 0.23;
  return [
    at(x, y, {}, move("rise", start, [
      rect(-w / 2, -hh, w, hh + 10, "#0d0610", { opacity: 0.22, transform: "translate(4 3)" }),
      rect(-w / 2, -hh, w, hh + 10, k.linear([[0, light(color, 0.16)], [1, dark(color, 0.25)]], [0, 0, 1, 1])),
      ...(tower ? [] : [rect(w * 0.18, -hh - roof * 0.86, w * 0.13, roof * 0.6, dark(color, 0.35)), rect(w * 0.16, -hh - roof * 0.9, w * 0.17, 4, "#ffffff", { rx: 2 })]),
      path(`M${-w * 0.6} ${-hh + 3}L0 ${-hh - roof}L${w * 0.6} ${-hh + 3}Z`, dark(color, 0.5)),
      path(`M${-w * 0.64} ${-hh + 5}Q${-w * 0.2} ${-hh - roof * 0.55} 0 ${-hh - roof - 3}Q${w * 0.2} ${-hh - roof * 0.55} ${w * 0.64} ${-hh + 5}Q${w * 0.5} ${-hh + 8} ${w * 0.42} ${-hh - 1}Q${w * 0.3} ${-hh + 3} ${w * 0.22} ${-hh - roof * 0.36}L0 ${-hh - roof * 0.66}L${-w * 0.22} ${-hh - roof * 0.36}Q${-w * 0.3} ${-hh + 4} ${-w * 0.4} ${-hh}Q${-w * 0.52} ${-hh + 9} ${-w * 0.64} ${-hh + 5}Z`, k.linear([[0, "#ffffff"], [1, "#dfe8f0"]])),
      ...windows.map(([wx, wy]) => rect(wx, wy, s, s * 1.2, dark(color, 0.62), { rx: 1 })),
      ...(tower ? [line(`M0 ${-hh - roof - 3}V${-hh - roof - 15}M-4 ${-hh - roof - 11}H4`, "#d9a24a", 1.6)] : [rect(w * 0.1, -hh * 0.3, s, hh * 0.3 + 4, dark(color, 0.6), { rx: 2 })]),
    ])),
    at(x, y, {}, move("lit", lamp, windows.flatMap(([wx, wy]) => [
      k.glow(wx + s / 2, wy + s * 0.6, s * 2.3, "#ffb84d", 0.6),
      rect(wx, wy, s, s * 1.2, k.linear([[0, "#fff0b8"], [1, "#ffb54a"]]), { rx: 1 }),
      line(`M${round(wx + s / 2)} ${round(wy)}v${round(s * 1.2)}M${round(wx)} ${round(wy + s * 0.55)}h${round(s)}`, "#7a4418", 0.9),
    ]))),
  ];
}
function bauble(k: Kit, x: number, y: number, r: number, color: string, start: number) {
  return at(x, y, {}, move("grow", start, [
    circle(1.5, 3.5, r, "#0d0610", { opacity: 0.32 }),
    circle(0, 0, r, k.ball(color)),
    path(`M${-r * 0.94} ${-r * 0.1}Q0 ${r * 0.34} ${r * 0.94} ${-r * 0.1}V${r * 0.16}Q0 ${r * 0.62} ${-r * 0.94} ${r * 0.16}Z`, light(color, 0.42), { opacity: 0.4 }),
    ellipse(-r * 0.36, -r * 0.44, r * 0.22, r * 0.14, "#ffffff", { opacity: 0.9, transform: `rotate(-35 ${round(-r * 0.36)} ${round(-r * 0.44)})` }),
    rect(-r * 0.2, -r * 1.22, r * 0.4, r * 0.28, "#e7bd66", { rx: 1 }),
  ]));
}

/** The skyline for the last night of the year, reflected in the river. */
const skyline = "M-10 0V-34H16V-52H40V-30H52V-78L62 -90L72 -78V-40H88V-60H112V-34H124V-46Q136 -66 148 -46V-34H166V-98H171V-122H174V-98H179V-34H200V-56H226V-30H240V-70H266V-44H282V-88L292 -112L302 -88V-36H318V-54H344V-32H356V-66H380V-40H410V0Z";

export const festive: Record<string, Drawing> = {
  // Four candles behind a snowed-in window, lit one after the other.
  candlelight: {
    height: 326,
    draw: (k) => {
      const wood = k.linear([[0, "#f4e7cc"], [0.5, "#dcc59c"], [1, "#b2956a"]]);
      const bar = (x: number, y: number, w: number, hh: number) => group(rect(x, y, w, hh, "#04121a", { opacity: 0.4, transform: "translate(3 4)" }), rect(x, y, w, hh, wood), rect(x, y, w, 1.2, "#ffffff", { opacity: 0.5 }));
      const candles: [number, number, number][] = [[104, 58, 15], [168, 86, 17], [234, 72, 16], [298, 50, 15]];
      return [
        rect(40, 14, 320, 270, k.linear([[0, "#06151f"], [0.6, "#16405a"], [1, "#2f6480"]])),
        k.dust(60, [44, 16, 312, 190], "#ffffff", 5, 1.6),
        snowfall(0.2, 26, [46, 18, 308, 256], 34, 71),
        at(286, 70, {}, k.glow(0, 0, 60, "#fff3cf", 0.5), circle(0, 0, 17, k.ball("#ffe9b8"))),
        path(ridge([[40, 206], [110, 176], [190, 200], [270, 170], [360, 196]], 284), "#3d6f88"),
        ...[[64, 206, 40], [86, 212, 56], [334, 200, 60], [312, 208, 42], [350, 210, 46]].map(([x, y, s]) => at(x, y, {}, k.pine(s, "#2b5a63", "#eaf4f8"))),
        ...house(k, 236, 226, 40, 32, "#7a4a3a", 0.1, 1), ...house(k, 196, 226, 20, 46, "#8a6a58", 0.15, 1.2, true), ...house(k, 152, 228, 38, 30, "#6a4d5c", 0.2, 1.4),
        path(ridge([[40, 236], [120, 220], [210, 232], [300, 218], [360, 230]], 284), k.linear([[0, "#ffffff"], [1, "#b9d3e2"]])),
        bar(30, 6, 14, 280), bar(356, 6, 14, 280), bar(194, 10, 11, 276), bar(30, 126, 340, 10), bar(30, 2, 340, 14),
        path("M44 284V252Q70 262 78 284ZM356 284V246Q326 258 316 284ZM205 136V118Q218 124 226 126H205ZM44 126V108Q56 120 74 126Z", "#ffffff", { opacity: 0.93 }),
        path("M0 282H400V306H0Z", "#04121a", { opacity: 0.4, transform: "translate(0 7)" }), rect(8, 280, 384, 24, wood), rect(8, 280, 384, 1.5, "#ffffff", { opacity: 0.7 }), rect(20, 304, 360, 10, "#8d7146"),
        ...candles.flatMap(([x, hh, w], i) => [
          at(x, 282, {}, move("stand", 0.5 + i * 0.15, [
            ellipse(3, 0, w + 9, 5, "#3a2814", { opacity: 0.45 }), ellipse(0, -1, w + 6, 5, k.foil()),
            path(`M${-w} ${-hh}Q${-w * 0.3} ${-hh + 9} ${w} ${-hh}V-3Q0 4 ${-w} -3Z`, k.linear([[0, "#d5b98a"], [0.3, "#fffaf0"], [0.65, "#f6e6c6"], [1, "#b99863"]], [0, 0, 1, 0])),
            path(`M${-w} ${-hh}V${-hh + 22}Q${-w + 3} ${-hh + 27} ${-w + 6} ${-hh + 20}V${-hh + 11}Q${-w + 9} ${-hh + 8} ${-w + 12} ${-hh + 13}V${-hh + 4}Z`, "#fffdf6"),
            ellipse(0, -hh + 1, w, 4.5, k.radial([[0, "#ffd68c"], [1, "#fff3da"]])), line(`M0 ${-hh + 1}V${-hh - 7}`, "#2e1d0e", 1.8),
          ])),
          at(x, 277 - hh, {}, k.flame(12, 2.2 + i * 1.05)),
        ]),
        taper(k, candles.map(([x, hh], i): [number, number, number] => [2.2 + i * 1.05, x, 275 - hh]), "#b8894e"),
        ...[[22, 288, -8, 78, 3], [48, 294, 6, 64, 5], [378, 288, 188, 78, 7], [350, 294, 174, 64, 9]].map(([x, y, r, l, s], i) => at(x, y, { turn: r }, move("grow", 0.9 + i * 0.1, k.twig(l, s)))),
        ...[[60, 288, 6.5], [72, 295, 5.5], [50, 297, 5], [338, 288, 6.5], [326, 295, 5.5], [350, 298, 5]].map(([x, y, r], i) => at(x, y, {}, move("grow", 1.4 + i * 0.06, circle(0, 0, r, k.ball("#c0302b"))))),
      ];
    },
  },

  // Brown paper gets its ribbon, the bow is tied and a twig tucked in.
  parcel: {
    height: 330,
    draw: (k) => {
      const satin = (dir: number[]) => k.linear([[0, "#7a101d"], [0.18, "#c5303f"], [0.42, "#ee6b72"], [0.55, "#c02b3b"], [0.85, "#96192a"], [1, "#6d0d19"]], dir);
      const loop = (flip: boolean, start: number) => at(200, 158, { flip }, move("grow", start, [
        path("M4 -4C34 -66 118 -92 138 -46C150 -10 74 26 6 12Z", "#2a1206", { opacity: 0.32, transform: "translate(3 9)" }),
        path("M4 -4C34 -66 118 -92 138 -46C150 -10 74 26 6 12Z", satin([0, 0, 1, 1])),
        path("M18 -2C48 -42 98 -58 114 -34C120 -12 66 8 18 6Z", k.linear([[0, "#4a0810"], [1, "#8d1826"]])),
        path("M4 -4C34 -66 118 -92 138 -46C118 -72 56 -54 18 -2Z", k.linear([[0, "#ffb0b0"], [0.4, "#e2505c"], [1, "#b02434"]])),
        line("M12 8Q60 14 104 -8M14 5Q50 4 84 -10M20 -14Q56 -52 96 -64", "#ffc9c9", 0.9, { opacity: 0.55 }),
      ]));
      return [
        line(range(22).map((i) => `M${i * 19 - 6} 0L${i * 19 - 14} 330`).join(""), "#8a6238", 0.6, { opacity: 0.18 }),
        path("M0 0H400V330H0Z", k.radial([[0, "#ffffff", 0.32], [1, "#7a522a", 0.2]], 0.4, 0.3, 0.8)),
        line("M0 62L400 44M300 0L322 330", "#8a6238", 1, { opacity: 0.25 }), line("M0 63.5L400 45.5M301.500 0L323.500 330", "#ffffff", 0.8, { opacity: 0.35 }),
        move("from", 0.1, [rect(-10, 136, 420, 46, "#2a1206", { opacity: 0.25, transform: "translate(0 5)" }), rect(-10, 136, 420, 44, satin([0, 0, 0, 1])), line("M-10 140H410M-10 176H410", "#ffb7b7", 0.8, { opacity: 0.6 })], { "--x": "-420px" }),
        move("from", 0.5, [rect(178, -10, 46, 350, "#2a1206", { opacity: 0.25, transform: "translate(4 0)" }), rect(178, -10, 44, 350, satin([0, 0, 1, 0])), line("M182 -10V340M218 -10V340", "#ffb7b7", 0.8, { opacity: 0.6 })], { "--y": "-350px" }),
        ...[[232, 168, 28, 128, 3], [226, 160, 56, 110, 5], [236, 156, 4, 116, 8]].map(([x, y, r, l, s], i) => at(x, y, { turn: r }, move("grow", 1.7 + i * 0.12, group(at(3, 6, {}, line(`M0 0H${l}`, "#2a1206", 16, { opacity: 0.18 })), k.twig(l, s, "#3b7350"))))),
        at(168, 170, { turn: 118 }, move("grow", 1.9, k.twig(96, 11, "#3b7350"))),
        at(200, 160, {}, move("grow", 1.05, [
          path("M-6 6C-26 44 -50 92 -84 124L-58 122L-50 146C-22 110 0 60 12 16Z", "#2a1206", { opacity: 0.3, transform: "translate(3 8)" }), path("M-6 6C-26 44 -50 92 -84 124L-58 122L-50 146C-22 110 0 60 12 16Z", satin([1, 0, 0, 1])),
          path("M6 6C24 48 42 84 70 118L46 118L36 142C14 106 -4 58 -12 16Z", "#2a1206", { opacity: 0.3, transform: "translate(3 8)" }), path("M6 6C24 48 42 84 70 118L46 118L36 142C14 106 -4 58 -12 16Z", satin([0, 0, 1, 1])),
        ])),
        loop(true, 1.3), loop(false, 1.45),
        at(200, 158, {}, move("grow", 1.65, [path("M-20 -19Q0 -28 20 -19Q27 2 20 22Q0 30 -20 22Q-27 2 -20 -19Z", "#2a1206", { opacity: 0.4, transform: "translate(2 6)" }), path("M-20 -19Q0 -28 20 -19Q27 2 20 22Q0 30 -20 22Q-27 2 -20 -19Z", satin([0, 0, 1, 0])), line("M-9 -20Q-14 2 -9 23M7 -21Q12 2 7 24", "#5d0914", 1.5, { opacity: 0.6 })])),
        ...[[262, 184, 8], [276, 172, 7], [270, 196, 6.5]].map(([x, y, r], i) => at(x, y, {}, move("grow", 2.2 + i * 0.1, [circle(1, 3, r, "#2a1206", { opacity: 0.4 }), circle(0, 0, r, k.ball("#c9202c"))]))),
        at(316, 226, { turn: 16 }, move("grow", 2.1, range(6).map((i) => at(0, 0, { turn: i * 60 }, path("M0 0L8 -12L0 -32L-8 -12Z", "#2a1206", { opacity: 0.25, transform: "translate(2 4)" }), path("M0 0L8 -12L0 -32Z", "#a8733c"), path("M0 0L-8 -12L0 -32Z", "#6f4520"), ellipse(0, -15, 2.6, 5, k.ball("#8d3f1c")))))),
        at(92, 86, { turn: -14 }, pendulum(2.6, 26, 1.8, 11, ...[
          path("M-34 -20H26L40 0L26 20H-34Z", "#2a1206", { opacity: 0.3, transform: "translate(3 6)" }), path("M-34 -20H26L40 0L26 20H-34Z", k.linear([[0, "#fffaf0"], [1, "#eadabd"]])), circle(28, 0, 3.4, "#9d7343"), line("M30 0C56 10 74 34 104 62", "#f3e9d6", 1.5),
          line("M-24 -6Q-12 -14 -4 -5T14 -7M-24 6H10", "#a5212f", 1.3, { opacity: 0.75 }),
        ])),
        k.hem(330),
      ];
    },
  },

  // The tree grows tier by tier, is trimmed, lit, and gets its star.
  fir: {
    height: 434,
    draw: (k) => {
      // Half width and height of each layer of branches, from the ground up.
      const tiers: [number, number, number][] = [[362, 128, 78], [320, 113, 74], [278, 97, 70], [236, 80, 66], [196, 63, 60], [158, 45, 54], [122, 28, 50]];
      const branches = (y: number, w: number, hh: number, seed: number) => {
        const d = dice(seed);
        const n = Math.round(w / 6.5);
        const hem = range(n * 2 + 1).map((i) => {
          const x = -w + (i * w) / n;
          return `${round(x)} ${round(i % 2 ? -10 + d(-3, 3) : 6 - Math.abs(x / w) * 10 + d(-2, 4))}`;
        });
        const body = `M0 ${-hh}Q${-w * 0.42} ${-hh * 0.42} ${-w} -4L${hem.join("L")}L${w} -4Q${w * 0.42} ${-hh * 0.42} 0 ${-hh}Z`;
        const needles = (count: number, lift: number) => range(count).map(() => {
          const t = d(0.12, 1);
          const x = d(-1, 1) * w * t;
          const yy = -hh * (1 - t) + d(0, 1) * lift;
          return `M${round(x)} ${round(yy)}l${round((x / w) * 9 + d(-1.5, 1.5))} ${round(d(6, 12))}`;
        }).join("");
        return at(200, y, {},
          path(body, "#04130c", { opacity: 0.4, transform: "translate(0 9)" }),
          path(body, k.linear([[0, "#4b8a63"], [0.5, "#2c6446"], [1, "#143a29"]])),
          line(needles(Math.round(w * 1.5), 6), "#0f3122", 1.5, { opacity: 0.75 }),
          line(needles(Math.round(w * 1.5), 6), "#79b287", 1, { opacity: 0.6 }),
          line(needles(Math.round(w * 0.5), 4), "#c9e6c6", 0.8, { opacity: 0.5 }),
        );
      };
      const lamps = tiers.slice(0, 6).flatMap(([y, w], t) => range(7 - Math.floor(t * 0.8)).map((i, _, all) => {
        const s = all.length > 1 ? i / (all.length - 1) : 0.5;
        const x = 200 + (s * 2 - 1) * (w * 0.74);
        return [x, y - 22 + Math.sin(s * Math.PI) * 13, t, i];
      }));
      const color = ["#c1272d", "#e0a63f", "#f0e3cc", "#c1272d", "#a7432f"];
      const balls: [number, number, number, number][] = [
        [110, 356, 11, 0], [160, 366, 10, 1], [214, 362, 12, 0], [268, 366, 10, 2], [304, 350, 9, 1], [134, 314, 10, 2], [184, 322, 10, 4], [240, 318, 11, 1], [284, 308, 9, 0],
        [152, 270, 9, 0], [206, 277, 10, 2], [256, 266, 9, 0], [168, 230, 8.5, 1], [226, 234, 9, 0], [180, 190, 8, 2], [220, 184, 7, 1], [198, 150, 7, 0],
      ];
      const gift = (x: number, w: number, hh: number, c: string, band: string, start: number, from: string) => at(x, 408, {}, move("from", start, [
        rect(-w / 2, -hh, w, hh, "#04130c", { opacity: 0.35, transform: "translate(4 3)" }), rect(-w / 2, -hh, w, hh, k.linear([[0, light(c, 0.24)], [1, dark(c, 0.28)]], [0, 0, 1, 1]), { rx: 1.5 }),
        rect(-w / 2 - 2, -hh - 3, w + 4, hh * 0.24, k.linear([[0, light(c, 0.34)], [1, dark(c, 0.08)]], [0, 0, 1, 1]), { rx: 1.5 }), rect(-4, -hh - 3, 8, hh + 3, band),
        path(`M0 ${-hh - 3}C-6 ${-hh - 20} -26 ${-hh - 18} -20 ${-hh - 6}Q-12 ${-hh} 0 ${-hh - 3}C6 ${-hh - 20} 26 ${-hh - 18} 20 ${-hh - 6}Q12 ${-hh} 0 ${-hh - 3}Z`, band), circle(0, -hh - 4, 3.5, light(band, 0.3)),
      ], { "--x": from }));
      return [
        k.dust(40, [0, 0, 400, 330], "#ffffff", 14, 1.2), snowfall(0.2, 26, [0, 0, 400, 390], 40, 19),
        move("lit", 3.3, k.glow(200, 230, 230, "#ffc766", 0.36)),
        move("rise", 0.05, path(ridge([[-10, 398], [90, 384], [200, 396], [310, 382], [410, 398]], 436), k.linear([[0, "#ffffff"], [1, "#c5d8d6"]]))),
        at(200, 404, {}, move("stand", 0.15, [ellipse(0, 0, 96, 8, "#0d2a1e", { opacity: 0.35 }), path("M-11 0L-8 -46H8L11 0Z", k.linear([[0, "#3b2417"], [0.4, "#8a5b3a"], [1, "#2e1a10"]], [0, 0, 1, 0])), path("M-24 2L-19 -20H19L24 2Z", k.linear([[0, "#7d1f1f"], [0.4, "#c84a3c"], [1, "#651515"]], [0, 0, 1, 0])), line("M-21.5 -9H21.500", "#e9bd62", 2.5)])),
        ...tiers.map(([y, w, hh], i) => move("drop", 0.4 + i * 0.2, branches(y, w, hh, i + 21))),
        // Tinsel, drawn once around every layer.
        ...tiers.slice(0, 6).map(([y, w], i) => move("draw", 1.85 + i * 0.09, line(`M${200 - w * 0.8} ${y - 26}Q200 ${y + 8} ${200 + w * 0.8} ${y - 26}`, k.foil(), 2.2))),
        ...balls.map(([x, y, r, c], i) => bauble(k, x, y, r, color[c], 2.1 + i * 0.05)),
        ...lamps.map(([x, y, t, i]) => at(x, y, {}, move("lit", 3 + +t * 0.1 + +i * 0.02, [k.glow(0, 0, 13, "#ffd37a", 0.85), ellipse(0, 0, 2.2, 3.2, "#fffbe6")]))),
        at(200, 62, {}, move("grow beat", 3.5, [k.glow(0, 0, 74, "#ffdb87", 0.8), path(star(25), "#04130c", { opacity: 0.3, transform: "translate(1 4)" }), path(star(25), k.foil("gold", 160)), ...range(5).map((i) => at(0, 0, { turn: i * 72 }, path("M0 -25L6.200 -8.5L0 0Z", "#8f6426", { opacity: 0.45 })))])),
        at(200, 62, {}, move("flash", 3.9, path(gleam(60), "#fff6d8", { opacity: 0.9 }))),
        gift(112, 54, 36, "#a32a2c", "#f0dcae", 2.5, "-170px"), gift(76, 34, 24, "#e6d6b4", "#a32a2c", 2.65, "-150px"), gift(284, 50, 44, "#c99a48", "#7c1c20", 2.6, "170px"), gift(326, 36, 26, "#3e7259", "#f0dcae", 2.75, "150px"),
        k.hem(434),
      ];
    },
  },

  // Lights go on in the village while the star passes over it.
  starlight: {
    height: 350,
    draw: (k) => [
      k.sky(350, [[0, "#8c2f24", 0], [0.35, "#7a2a2a"], [0.7, "#c05a3e"], [1, "#f0a56c"]]),
      k.dust(70, [0, 0, 400, 180], "#fff3e2", 31, 1.5),
      at(284, 62, {}, move("from twinkle", 1.9, [
        path("M4 -3L-190 74L-2 7Z", k.linear([[0, "#ffe5a8", 0], [1, "#fff2cc", 0.85]], [0, 1, 1, 0])), k.glow(0, 0, 58, "#ffe09a", 0.9), path(gleam(32), k.foil("gold", 160)), at(0, 0, { turn: 45, size: 0.5 }, path(gleam(32), "#fff6dc")),
      ], { "--x": "-330px", "--y": "130px", "--for": "4.2s" })),
      move("rise", 0.1, k.layer(ridge([[-10, 214], [70, 158], [150, 200], [240, 150], [330, 196], [410, 164]], 354), k.linear([[0, "#f3c2a6"], [1, "#b9594a"]]), 5)),
      move("rise", 0.25, k.layer(ridge([[-10, 236], [90, 212], [200, 236], [300, 210], [410, 232]], 354), k.linear([[0, "#ffe9d9"], [1, "#d9957f"]]), 5)),
      ...[[20, 238, 52], [44, 236, 38], [372, 232, 60], [392, 240, 46], [226, 240, 36], [344, 238, 38]].map(([x, y, s], i) => at(x, y, {}, move("stand", 0.5 + i * 0.07, k.pine(s, "#5d3340", "#fff3ea")))),
      ...house(k, 190, 256, 28, 62, "#a8503c", 0.5, 1.5, true), ...house(k, 128, 262, 50, 38, "#8f3a30", 0.6, 1.8), ...house(k, 258, 260, 56, 56, "#7c3340", 0.7, 2), ...house(k, 312, 266, 46, 34, "#a34c33", 0.8, 2.4), ...house(k, 76, 270, 46, 52, "#74303a", 0.85, 2.2),
      at(142, 204, {}, smoke(2, 20, 3.6, "#ffe9dc")), at(274, 180, {}, smoke(2.4, 20, 4, "#ffe9dc")),
      move("rise", 0.45, k.layer(ridge([[-10, 276], [80, 262], [180, 274], [290, 262], [410, 280]], 354), k.linear([[0, "#ffffff"], [1, "#f0d3c6"]]), 4)),
      move("lit", 2.3, [ellipse(130, 276, 40, 6, "#ffc569", { opacity: 0.45 }), ellipse(258, 274, 40, 6, "#ffc569", { opacity: 0.45 })]),
      move("rise", 0.6, path("M170 356C176 330 220 318 200 300S184 280 192 272H198C194 282 214 290 222 304S226 334 236 356Z", "#d9a893", { opacity: 0.6 })),
      at(276, 304, {}, move("stand sway", 1, [ellipse(6, 1, 26, 5, "#a56553", { opacity: 0.4 }), circle(0, -13, 15, k.ball("#eef2f6")), circle(0, -36, 10.5, k.ball("#eef2f6")), path("M-9 -31Q0 -25 10 -31L10 -27Q0 -21 -9 -27Z", "#b3372c"), path("M4 -26L9 -12H4L2 -25Z", "#b3372c"), rect(-7, -58, 14, 13, "#3a2030"), rect(-11, -46, 22, 3, "#3a2030"), circle(-3.5, -38, 1.2, "#2a1a20"), circle(3.5, -38, 1.2, "#2a1a20"), path("M0 -36L9 -34L0 -33Z", "#e4803a"), line("M-13 -17L-28 -29M13 -17L27 -25", "#6d4433", 1.6)])),
      at(62, 316, {}, move("stand", 0.9, k.pine(84, "#3f6a52", "#ffffff"))), at(22, 330, {}, move("stand", 0.8, k.pine(112, "#335c48", "#ffffff"))), at(374, 328, {}, move("stand", 0.85, k.pine(100, "#335c48", "#ffffff"))),
      move("rise", 0.7, k.layer(ridge([[-10, 324], [100, 310], [220, 326], [320, 312], [410, 322]], 354), "#ffffff", 3)),
    ],
  },

  // The wire catches fire and burns down in a ball of sparks.
  sparkler: {
    height: 330,
    draw: (k) => {
      const d = dice(77);
      const rays = range(110).map((i) => ({ a: d(0, 360), l: d(34, 132), f: d(6, 26), w: d(0.6, 1.9), hot: i % 3 === 0 }));
      return [
        k.dust(50, [0, 0, 400, 330], "#f2c46d", 6, 1.2),
        move("lit", 0.9, k.glow(200, 138, 210, "#ffae42", 0.42)),
        move("from", 0.1, [
          line("M200 138L262 340", "#000000", 4, { opacity: 0.4, transform: "translate(4 4)" }), line("M200 138L262 340", k.linear([[0, "#d7d3da"], [1, "#6c6872"]]), 3),
          line("M200 138L239 266", "#3b3633", 9), line("M200 138L239 266", "#8a8078", 6.5, { "stroke-dasharray": "1 3.4" }),
          line("M200 138L212 178", "#ffb14a", 7), line("M200 138L207 161", "#fff3cf", 5),
        ], { "--y": "220px", "--x": "60px" }),
        at(200, 138, {}, ...rays.map((r, i) => at(0, 0, { turn: r.a }, move(i % 3 ? "grow" : "grow twinkle", 0.9 + (r.l / 132) * 0.7 + (i % 9) * 0.03, [
          line(`M0 ${-r.f}Q${round(r.l * 0.05)} ${round(-r.l * 0.6)} 0 ${-r.l}`, r.hot ? "#fffaf0" : i % 2 ? "#ffc65c" : "#f39a35", r.w, { opacity: r.hot ? 1 : 0.85 }),
          ...(r.l > 78 ? [at(0, -r.l - 3, { turn: i * 31 }, line("M0 0L0 -8M0 0L6 -5M0 0L-6 -5M0 0L5 5M0 0L-5 5", r.hot ? "#ffffff" : "#ffd98a", 0.9))] : []),
        ])))),
        at(200, 138, {}, sparks(0.9, 17, 175)),
        at(200, 138, {}, move("lit", 0.8, [k.glow(0, 0, 58, "#ffffff", 1), circle(0, 0, 7, "#ffffff")]), move("flash", 0.8, path(gleam(110), "#fffdf2"))),
      ];
    },
  },

  // Rockets over the city, doubled in the river.
  fireworks: {
    height: 360,
    draw: (k) => {
      const lamps = dice(8);
      const windows = range(70).map(() => rect(Math.round(lamps(0, 78)) * 5 + 3, 246 - Math.round(lamps(1, 9)) * 7, 2.4, 3.4, lamps() > 0.3 ? "#ffce7a" : "#ffe9bd"));
      return [
        k.sky(360, [[0, "#461a41", 0], [0.3, "#30143f"], [0.68, "#6d2c5a"], [0.72, "#a14a62"]]),
        k.dust(50, [0, 0, 400, 180], "#ffe7e0", 3, 1.1),
        // One after the other. Those that burn out leave room for the ones that stay.
        at(70, 120, {}, rocket(k, 46, "#ffd98a", 0.9, 31, 130, false)), at(330, 104, {}, rocket(k, 58, "#ff7fa8", 1.8, 33, 146, false)), at(180, 82, {}, rocket(k, 66, "#9fd0ff", 2.9, 35, 168, false)),
        at(104, 98, {}, rocket(k, 72, "#ff9f5a", 4, 3, 150)), at(286, 74, {}, rocket(k, 88, "#ffd98a", 4.9, 5, 174)), at(196, 140, {}, rocket(k, 52, "#ff7fa8", 5.7, 7, 108)), at(352, 160, {}, rocket(k, 44, "#9fd0ff", 6.3, 9, 88)), at(40, 176, {}, rocket(k, 40, "#ff7fa8", 6.8, 11, 72)),
        move("rise", 0.1, [path(skyline, "#7a3560", { transform: "translate(12 252) scale(1 1.25)" })]),
        move("rise", 0.25, [path(skyline, k.linear([[0, "#3a1740"], [1, "#1c0a24"]]), { transform: "translate(0 252)" })]),
        move("lit", 0.7, windows),
        rect(-2, 251, 404, 111, k.linear([[0, "#a14a62"], [0.12, "#532149"], [1, "#220c2b"]])),
        move("show", 0.4, path(skyline, "#1c0a24", { transform: "translate(0 252) scale(1 -.55)", opacity: 0.55 })),
        ...[[104, "#ff9f5a", 4.75], [286, "#ffd98a", 5.65], [196, "#ff7fa8", 6.45], [352, "#9fd0ff", 7.05]].map(([x, c, t], i) => move("lit", +t, line(range(8).map((n) => { const w = 27 - n * 2 - (i % 2) * 3; return `M${round(+x - w + (n % 3) * 5)} ${264 + n * 10}H${round(+x + w - (n % 2) * 8)}`; }).join(""), String(c), 2.2, { opacity: 0.5 }))),
        move("rise", 0.35, [
          path("M-10 280H410V287H-10Z", "#12061a"), line(range(5).map((i) => `M${i * 100 - 50} 281Q${i * 100} 214 ${i * 100 + 50} 281`).join(""), "#12061a", 3), line(range(24).map((i) => { const x = i * 17 - 2; const p = ((x + 50) % 100) / 100; return `M${x} 281V${round(281 - 134 * p * (1 - p))}`; }).join(""), "#12061a", 1), path(range(5).map((i) => `M${i * 100 - 56} 285H${i * 100 - 44}V318H${i * 100 - 56}Z`).join(""), "#12061a"),
        ]),
        move("lit", 0.9, range(17).map((i) => circle(i * 25, 278, 1.9, "#ffdf9b"))),
      ];
    },
  },

  // The hands run up to twelve, then the sky goes off.
  midnight: {
    height: 350,
    draw: (k) => {
      const foil = k.foil();
      const roman = ["XII", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI"];
      const stroke = (s: string) => {
        // Roman numerals built from strokes: no font needed, and they take the foil.
        let x = 0;
        let d = "";
        for (const c of s) {
          if (c === "I") { d += `M${x + 1} -8V8`; x += 5; }
          if (c === "V") { d += `M${x} -8L${x + 5} 8L${x + 10} -8`; x += 13; }
          if (c === "X") { d += `M${x} -8L${x + 10} 8M${x + 10} -8L${x} 8`; x += 13; }
        }
        return { d, w: x - 3 };
      };
      // Each step overshoots a little, as clockwork does.
      const hand = (t: number) => {
        const s = Math.min(5, Math.max(0, t - 0.6));
        const done = Math.floor(s);
        const p = s - done;
        const tick = p < 0.72 ? 0 : p < 0.86 ? 1.18 * soft((p - 0.72) / 0.14) : 1 + 0.18 * (1 - (p - 0.86) / 0.14);
        return -30 + 6 * Math.min(5, done + tick);
      };
      return [
        k.sky(350, [[0, "#0e1230"], [0.7, "#232a5a"], [1, "#1b1f3b"]]),
        k.dust(80, [0, 0, 400, 340], "#e9edff", 15, 1.3),
        at(52, 70, {}, rocket(k, 58, "#ffd98a", 4.4, 13, 160)), at(350, 84, {}, rocket(k, 62, "#a9c4ff", 5, 17, 160)), at(40, 254, {}, rocket(k, 46, "#a9c4ff", 5.9, 19, 90)), at(362, 262, {}, rocket(k, 48, "#ffb3a0", 6.5, 23, 90)),
        move("lit", 4.5, k.glow(200, 176, 200, "#ffd98a", 0.42)),
        at(200, 176, {}, move("grow", 0.1, [
          circle(3, 9, 132, "#04061a", { opacity: 0.5 }), circle(0, 0, 132, foil), circle(0, 0, 124, "#0f1433"), circle(0, 0, 121, k.radial([[0, "#3a4486"], [0.7, "#222a5c"], [1, "#151a40"]])), circle(0, 0, 118, "none", { stroke: foil, "stroke-width": 0.9 }), circle(0, 0, 78, "none", { stroke: foil, "stroke-width": 0.7 }),
          ...range(60).map((i) => at(0, 0, { turn: i * 6 }, line(`M0 -115V${i % 5 ? -111 : -107}`, foil, i % 5 ? 0.9 : 2.4))),
          ...roman.map((s, i) => { const n = stroke(s); return at(0, 0, { turn: i * 30 }, h_(n, foil)); }),
          ...range(24).map((i) => at(0, 0, { turn: i * 15 }, path("M0 -72L4 -40L0 -18L-4 -40Z", foil, { opacity: i % 2 ? 0.16 : 0.32 }))),
        ])),
        // The last five steps to twelve, one a second.
        at(200, 176, {}, ride(0.8, 5.6, (t) => ({ turn: hand(t) / 12, opacity: span(t, 0, 0.4) }), path("M0 16L-6 4L-4.5 -46L-9 -52L0 -76L9 -52L4.500 -46L6 4Z", "#04061a", { opacity: 0.5, transform: "translate(3 5)" }), path("M0 16L-6 4L-4.5 -46L-9 -52L0 -76L9 -52L4.500 -46L6 4Z", foil))),
        at(200, 176, {}, ride(0.8, 5.6, (t) => ({ turn: hand(t), opacity: span(t, 0, 0.4) }), path("M0 22L-4 4L-3 -78L-6 -84L0 -112L6 -84L3 -78L4 4Z", "#04061a", { opacity: 0.5, transform: "translate(3 6)" }), path("M0 22L-4 4L-3 -78L-6 -84L0 -112L6 -84L3 -78L4 4Z", k.linear([[0, "#ffffff"], [1, "#c9d3f2"]])))),
        at(200, 176, {}, circle(0, 0, 8, foil), circle(0, 0, 3, "#151a40")),
        at(200, 58, {}, move("flash", 4.4, path(gleam(54), "#fffbe8"))),
      ];
    },
  },

  // Mist, a boat, and the first sun of the year.
  firstlight: {
    height: 350,
    draw: (k) => [
      k.sky(350, [[0, "#f7dfcf", 0], [0.3, "#fbd3b9"], [0.52, "#f7ab83"], [0.62, "#f39a72"]]),
      move("rise", 0.2, [k.glow(200, 186, 210, "#fff0c4", 0.95), circle(200, 186, 48, k.radial([[0, "#ffffff"], [0.6, "#fff0c9"], [1, "#ffcf8c"]]))], { "--y": "130px", "--for": "3s" }),
      move("show", 1.2, line(range(24).map((i) => { const a = Math.PI + ((i + 0.5) * Math.PI) / 24; const l = i % 2 ? 172 : 138; return `M${round(200 + Math.cos(a) * 66)} ${round(186 + Math.sin(a) * 66)}L${round(200 + Math.cos(a) * l)} ${round(186 + Math.sin(a) * l)}`; }).join(""), "#fff3d4", 1.6, { opacity: 0.6 })),
      move("rise", 0.15, k.layer(ridge([[-10, 184], [50, 142], [110, 178], [170, 160], [240, 194], [300, 156], [350, 134], [410, 168]], 230), k.linear([[0, "#d99a94"], [1, "#efb39c"]]), 4)),
      move("rise", 0.3, k.layer(ridge([[-10, 200], [40, 176], [120, 204], [190, 216], [262, 208], [330, 178], [410, 196]], 232), k.linear([[0, "#a76877"], [1, "#d08f8b"]]), 4)),
      ...[[18, 208, 30], [34, 210, 40], [52, 212, 28], [362, 206, 42], [380, 208, 32], [346, 208, 26]].map(([x, y, s], i) => at(x, y, {}, move("stand", 0.7 + i * 0.07, k.pine(s, "#6d4055")))),
      rect(-2, 216, 404, 136, k.linear([[0, "#fbc79d"], [0.25, "#e39a86"], [1, "#7d4a62"]])),
      move("lit", 1.2, line(range(13).map((n) => { const w = 62 - n * 1.5 - (n % 3) * 13; return `M${round(200 - w + (n % 2) * 9)} ${224 + n * 9}H${round(200 + w - (n % 4) * 5)}`; }).join(""), "#fff1cf", 2.8, { opacity: 0.8 })),
      move("from drift", 0.9, path("M-60 214Q20 200 120 212T300 208T460 214Q380 224 260 220T-60 222Z", "#fff1e4", { opacity: 0.75 }), { "--x": "90px", "--for": "3.4s" }),
      at(128, 268, {}, boat(1, 20, -170, ...[
        ellipse(2, 13, 52, 4.5, "#4a2b3a", { opacity: 0.35 }), path("M-48 -4Q0 8 50 -6Q42 13 22 14H-24Q-42 13 -48 -4Z", k.linear([[0, "#8d4b44"], [1, "#4a2636"]])), line("M-47 -3Q0 8 49 -5", "#f0b793", 1.5),
        path("M-10 4C-14 -12 -8 -22 0 -22S12 -12 10 4Z", "#4a2b3a"), circle(1, -29, 6.5, "#4a2b3a"),
        // The oars dip in, pull, and come back above the water.
        at(2, -10, {}, ride(1, 13, (t) => { const go = calm(t, 13, 3); return { turn: Math.sin(t * 1.9) * 17 * go, y: Math.cos(t * 1.9) * 2 * go }; }, line("M6 -2L34 30M0 0L-24 26", "#5d3344", 2))),
      ])),
      birds([[276, 66, 16], [312, 92, 12], [252, 98, 10], [335, 60, 9]], "#4a2b3a", 2.2, 16, [-250, 80]),
      ...range(17).map((i) => { const x = i < 9 ? 10 + i * 9 : 312 + (i - 9) * 11; const l = 48 + ((i * 17) % 6) * 11; const b = (i % 5) - 2; return at(x, 354, {}, move("stand sway", 0.6 + (i % 6) * 0.08, [line(`M0 0Q${b} ${-l * 0.6} ${b * 5} ${-l}`, "#4a2b3a", 2), ellipse(b * 5, -l - 5, 2.8, 9, k.linear([[0, "#8a4f42"], [1, "#4a2430"]]), { transform: `rotate(${b * 5} ${b * 5} ${-l - 5})` })])); }),
    ],
  },
};

function h_(numeral: { d: string; w: number }, foil: string) {
  return at(-numeral.w / 2, -94, {}, line(numeral.d, foil, 2));
}
