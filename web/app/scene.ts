import { Component, Input } from "@angular/core";

/**
 * The large drawing of a card. Unlike the small motif in the pickers it runs
 * to the edge of the card; where it sits is decided by layoutOf(). Classes
 * name what a part does when the card opens (07-opened-card.css): rise, drop,
 * grow, sway, lit, slide. --d is its place in the sequence.
 */
@Component({ selector: "pc-scene", templateUrl: "scene.html" })
export class Scene {
  @Input({ required: true }) theme = "";

  range(n: number) {
    return Array.from({ length: n }, (_, i) => i);
  }
  /** Fixed pseudo-random number from 0 to 1, the same on every visit. */
  private spread(i: number) {
    const x = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return x - Math.floor(x);
  }
  /** Small dots over an area, as one path. */
  dots(n: number, x: number, y: number, w: number, h: number, seed = 0) {
    return this.range(n)
      .map((i) => {
        const r = 0.8 + this.spread(i + seed + 90) * 1.1;
        const px = (x + this.spread(i * 2 + seed) * w).toFixed(1);
        const py = (y + this.spread(i * 2 + seed + 1) * h).toFixed(1);
        return `M${px} ${py}m${-r} 0a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
      })
      .join("");
  }
  /** Water or hills: a wavy line across the card, closed at the bottom. */
  wave(
    y: number,
    height: number,
    length: number,
    shift: number,
    bottom: number,
  ) {
    let d = `M${-shift} ${y}`;
    for (let x = -shift; x < 400; x += length)
      d += `q${length / 4} ${-height} ${length / 2} 0t${length / 2} 0`;
    return d + `V${bottom}H${-shift}Z`;
  }
  private on(q: number[], t: number) {
    const at = (a: number, b: number, c: number) =>
      (1 - t) ** 2 * a + 2 * (1 - t) * t * b + t * t * c;
    return [at(q[0], q[2], q[4]), at(q[1], q[3], q[5])];
  }
  /** Fir needles along a curved twig, as one path. */
  needles(q: number[], count: number, length: number, seed: number) {
    return this.range(count)
      .map((i) => {
        const t = (i + 1) / (count + 1);
        const [x, y] = this.on(q, t);
        const [x2, y2] = this.on(q, t + 0.01);
        const along = Math.atan2(y2 - y, x2 - x);
        const l =
          length * (1 - t * 0.45) * (0.8 + this.spread(i + seed) * 0.35);
        return [0.75, -0.75]
          .map(
            (a) =>
              `M${x.toFixed(1)} ${y.toFixed(1)}l${(Math.cos(along + a) * l).toFixed(1)} ${(Math.sin(along + a) * l).toFixed(1)}`,
          )
          .join("");
      })
      .join("");
  }
  /** Places along a half circle, for the arch of leaves. */
  arch(count: number, r: number) {
    return this.range(count).map((i) => {
      const a = Math.PI * (1 + i / (count - 1));
      return {
        at: `translate(${(200 + r * Math.cos(a)).toFixed(1)} ${(205 + r * Math.sin(a)).toFixed(1)}) rotate(${((a * 180) / Math.PI + (i < count / 2 ? 90 : -90) + (i % 2 ? 38 : -38)).toFixed(1)})`,
        d: Math.abs(i - (count - 1) / 2) / count,
      };
    });
  }
  /** Sparks around a point: turn, inner and outer end, and place in time. */
  rays(n: number) {
    return this.range(n).map((i) => {
      const to = 34 + this.spread(i + 300) * 62;
      return {
        turn: (i * 360) / n + this.spread(i + 200) * 5,
        from: 10 + this.spread(i + 400) * 14,
        to,
        star: to > 72,
        d: to / 6,
      };
    });
  }
  petal(r: number) {
    return `M0 0C${-r * 0.6} ${-r * 0.3} ${-r * 0.5} ${-r * 1.02} ${-r * 0.12} ${-r * 0.95}Q0 ${-r * 0.86} ${r * 0.12} ${-r * 0.95}C${r * 0.5} ${-r * 1.02} ${r * 0.6} ${-r * 0.3} 0 0Z`;
  }
  readonly heart =
    "M0 9C-3 5 -10 1 -10 -5C-10 -10 -3 -11 0 -5C3 -11 10 -10 10 -5C10 1 3 5 0 9Z";
  readonly star = "M0 -10Q1 0 7 0Q1 0 0 10Q-1 0 -7 0Q-1 0 0 -10Z";
  readonly leaf = "M0 0C12 -15 38 -17 56 -3C40 12 14 13 0 0Z";
  readonly small = "M0 0C5 -7 17 -8 25 -1C17 6 6 6 0 0Z";
  readonly oak =
    "M0 0C6 -4 8 -12 16 -12C20 -18 28 -16 30 -12C36 -18 46 -16 46 -9C54 -12 62 -6 68 0C62 6 54 12 46 9C46 16 36 18 30 12C28 16 20 18 16 12C8 12 6 4 0 0Z";
  readonly ginkgo =
    "M0 0L0 -16Q-24 -55 -58 -54Q-45 -88 -6 -84L0 -67L6 -84Q45 -88 58 -54Q24 -55 0 -16Z";
}
