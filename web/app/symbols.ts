import { Component, Input } from "@angular/core";

@Component({ selector: "pc-motif:not([occasion])", templateUrl: "motif.html" })
export class Motif {
  @Input({ required: true }) theme = "";
}

/** Drawings of the occasion cards: <pc-motif occasion theme="fir">. */
@Component({ selector: "pc-motif[occasion]", templateUrl: "occasion-motif.html" })
export class OccasionMotif {
  @Input({ required: true }) theme = "";
  needles = Array.from({ length: 16 }, (_, i) => 8 + i * 6);
  leaves = Array.from({ length: 20 }, (_, i) => i);
  twelve = this.around(12);
  around(n: number) {
    return Array.from({ length: n }, (_, i) => (i * 360) / n);
  }
  /** A pair of fir needles, shorter towards the tip of the branch. */
  needle(x: number, length: number) {
    const n = 13 - (x / length) * 7;
    return `M${x} 0l${n * 0.7} ${-n}M${x} 0l${n * 0.7} ${n}`;
  }
  /** Shallow water from x to 240 - x. */
  wave(x: number, y: number) {
    const count = Math.round((240 - 2 * x) / 16);
    const half = (240 - 2 * x) / count / 2;
    return `M${x} ${y}` + `q${half / 2} -5 ${half} 0t${half} 0`.repeat(count);
  }
}

@Component({ selector: "pc-card-symbol", templateUrl: "card-symbol.html" })
export class CardSymbol {
  @Input({ required: true }) kind = "birthday";
}
