import { Directive, ElementRef, inject, Input, type OnDestroy, type OnInit } from "@angular/core";

/** What crosses the page once while the card is being read. */
export type Fall = "snow" | "ember" | "spark" | "rocket" | "petal" | "leaf" | "paper" | "bubble" | "glint";

type Piece = {
  x: number;
  y: number;
  /** Speed in pixels a second. */
  vx: number;
  vy: number;
  size: number;
  /** Near pieces are larger, faster and clearer. */
  near: number;
  turn: number;
  spin: number;
  phase: number;
  color: string;
  age: number;
  life: number;
};

const pieces: Record<Fall, number> = {
  snow: 80, ember: 36, spark: 200, rocket: 0, petal: 32, leaf: 24, paper: 90, bubble: 36, glint: 32,
};
/** Seconds in which new pieces appear. Nothing waits for it: the words are there before it ends. */
const span: Record<Fall, number> = {
  snow: 6, ember: 5, spark: 3, rocket: 4, petal: 4, leaf: 4, paper: 1, bubble: 5, glint: 5,
};
const between = (a: number, b: number) => a + Math.random() * (b - a);

/**
 * Draws one effect over the whole page and then removes its canvas. Nothing
 * repeats, nothing can be clicked, and it never starts with reduced motion.
 */
@Directive({ selector: "canvas[pcEffect]" })
export class Effect implements OnInit, OnDestroy {
  @Input({ required: true, alias: "pcEffect" }) kind: Fall = "glint";
  private canvas = inject<ElementRef<HTMLCanvasElement>>(ElementRef).nativeElement;
  private frame = 0;
  private live: Piece[] = [];
  private colors: string[] = [];
  private width = 0;
  private height = 0;
  private made = 0;
  private rockets = 0;
  private words: DOMRect[] = [];

  ngOnInit() {
    const pen = this.canvas.getContext("2d");
    if (!pen || matchMedia("(prefers-reduced-motion: reduce)").matches) return this.canvas.remove();
    const css = getComputedStyle(this.canvas);
    const gold = css.getPropertyValue("--gold").trim() || "#cf9f4c";
    this.colors = {
      snow: ["#ffffff"],
      ember: ["#ffc56b", "#ffe2a6", "#f59a4a"],
      spark: ["#fff3cf", "#ffc65c", "#f39a35"],
      rocket: ["#ffd98a", "#ff9f7a", "#ff8fb0", "#a9c4ff", "#ffffff"],
      petal: ["#f4c3cd", "#e58aa4", "#fbe3e0", "#d6587c"],
      leaf: ["#d8a045", "#c07a34", "#8b9a56", "#a9602e"],
      paper: [gold, "#d2653d", "#3f8f94", "#f0d9a4", "#b0486a"],
      bubble: [gold],
      glint: ["#fff6d8", gold],
    }[this.kind];
    let last = performance.now();
    let time = 0;
    const step = (now: number) => {
      // A tab in the background gets no frames; it goes on where it was.
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      this.fit(pen);
      this.add(time);
      pen.clearRect(0, 0, this.width, this.height);
      this.live = this.live.filter((p) => this.move(p, dt));
      this.words = [...document.querySelectorAll(".guest .greeting > :not(pc-scene)")].map((el) => el.getBoundingClientRect());
      for (const p of this.live) this.draw(pen, p);
      if (time < span[this.kind] || this.live.length) this.frame = requestAnimationFrame(step);
      else this.canvas.remove();
    };
    this.frame = requestAnimationFrame(step);
  }
  ngOnDestroy() {
    cancelAnimationFrame(this.frame);
  }

  private fit(pen: CanvasRenderingContext2D) {
    const scale = Math.min(devicePixelRatio || 1, 2);
    const { clientWidth: w, clientHeight: hh } = this.canvas;
    if (w === this.width && hh === this.height) return;
    this.width = w;
    this.height = hh;
    this.canvas.width = w * scale;
    this.canvas.height = hh * scale;
    pen.setTransform(scale, 0, 0, scale, 0, 0);
  }

  private add(time: number) {
    if (this.kind === "rocket") {
      // Five rockets, one after the other, left and right of the middle.
      while (this.rockets < 5 && time > this.rockets * 0.75) this.burst(this.rockets++);
      return;
    }
    const due = Math.min(1, time / span[this.kind]) * pieces[this.kind];
    while (this.made < due) this.live.push(this.make(this.made++));
  }

  private make(i: number): Piece {
    const near = between(0.6, 1.15);
    const p: Piece = {
      x: Math.random() * this.width, y: -30, vx: 0, vy: 0, size: 0, near,
      turn: between(0, 6.28), spin: between(-1.6, 1.6), phase: between(0, 6.28),
      color: this.colors[i % this.colors.length], age: 0, life: 14,
    };
    // Fast enough to be off the lower edge of any screen in about five and a half seconds.
    const fall = (this.height + 60) / 5.5;
    switch (this.kind) {
      case "snow": return { ...p, size: 4.4 * near, vy: fall * near * 1.1, vx: between(-14, 14) };
      case "petal": return { ...p, size: 13 * near, vy: fall * near * 1.1, vx: between(-10, 34) };
      case "leaf": return { ...p, size: 17 * near, vy: fall * near * 1.1, vx: between(-24, 24) };
      // Thrown from both lower corners, then it flutters down.
      case "paper": {
        const side = i % 2 ? 1 : -1;
        return {
          ...p, x: side > 0 ? -10 : this.width + 10, y: this.height * between(0.55, 0.8), size: 9 * near,
          vx: side * between(0.25, 1) * Math.min(this.width, 900), vy: -between(0.75, 1.35) * this.height, spin: between(-6, 6), life: 6.5,
        };
      }
      case "ember": return { ...p, y: this.height + 20, size: 3 * near, vy: -fall * near * 0.9, life: between(3.6, 5.4) };
      case "bubble": return { ...p, y: this.height + 20, size: 9 * near, vy: -fall * near * 1.1, life: between(3.6, 5.4) };
      case "glint": return { ...p, y: Math.random() * this.height, size: 15 * near, life: between(1, 1.8), spin: 0.5 };
      default: {
        const [x, y] = this.origin();
        const a = between(0, 6.28);
        const v = between(90, 460);
        return { ...p, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, size: 2.3 * near, life: between(0.8, 2) };
      }
    }
  }
  /** Sparks come from the burning tip of the drawing, wherever it is on the screen. */
  private origin(): [number, number] {
    const box = document.querySelector(".guest pc-scene svg")?.getBoundingClientRect();
    return box ? [box.left + box.width / 2, box.top + box.height * 0.42] : [this.width / 2, this.height / 4];
  }
  private burst(n: number) {
    const x = this.width * [0.24, 0.78, 0.5, 0.14, 0.88][n];
    const y = this.height * [0.22, 0.16, 0.34, 0.46, 0.4][n];
    const reach = Math.min(this.width, this.height) * between(0.42, 0.6);
    const color = this.colors[n % this.colors.length];
    for (let i = 0; i < 96; i++) {
      const a = (i / 32) * Math.PI + between(-0.06, 0.06);
      const v = reach * [1, 0.72, 0.42][i % 3] * between(0.85, 1.12);
      this.live.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, size: 2.1, near: 1, turn: 0, spin: 0,
        phase: between(0, 6.28), color: i % 5 ? color : "#ffffff", age: 0, life: between(1.3, 2.1),
      });
    }
  }

  private move(p: Piece, dt: number) {
    p.age += dt;
    p.turn += p.spin * dt;
    let sway = 0;
    switch (this.kind) {
      case "snow": sway = Math.sin(p.age * 1.1 + p.phase) * 16; break;
      case "petal":
      case "leaf": sway = Math.sin(p.age * 1.7 + p.phase) * 58 * p.near; break;
      case "ember":
      case "bubble": sway = Math.sin(p.age * 1.4 + p.phase) * 22; break;
      case "paper": {
        const drag = Math.exp(-2.1 * dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 400 * dt;
        sway = Math.sin(p.age * 3 + p.phase) * 34;
        break;
      }
      case "spark": p.vy += 300 * dt; p.vx *= Math.exp(-0.9 * dt); break;
      case "rocket": {
        const drag = Math.exp(-1.9 * dt);
        p.vx *= drag;
        p.vy = p.vy * drag + 46 * dt;
      }
    }
    p.x += (p.vx + sway) * dt;
    p.y += p.vy * dt;
    const down = p.vy > 0 && p.y > this.height + 40;
    const up = p.vy < 0 && p.y < -40;
    return p.age < p.life && !down && !(up && this.kind !== "paper");
  }

  /** Nothing covers the name or the words: pieces fade out on their way there. */
  private clear(p: Piece) {
    let far = 1;
    for (const box of this.words) {
      const dx = Math.max(box.left - p.x, p.x - box.right, 0);
      const dy = Math.max(box.top - p.y, p.y - box.bottom, 0);
      far = Math.min(far, Math.max(0, Math.hypot(dx, dy) - p.size) / 24);
    }
    return far;
  }

  private draw(pen: CanvasRenderingContext2D, p: Piece) {
    const clear = this.clear(p);
    if (!clear) return;
    const left = 1 - p.age / p.life;
    const s = p.size;
    pen.save();
    pen.fillStyle = pen.strokeStyle = p.color;
    pen.globalAlpha = Math.min(1, p.age * 4) * Math.min(1, left * 3) * (0.5 + p.near * 0.4) * clear;
    if (this.kind === "spark" || this.kind === "rocket") {
      // A short trail against the direction of flight.
      pen.lineWidth = s;
      pen.lineCap = "round";
      pen.globalAlpha *= left < 0.5 ? 0.6 + 0.4 * Math.sin(p.age * 40 + p.phase) : 1;
      pen.beginPath();
      pen.moveTo(p.x, p.y);
      pen.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045);
      pen.stroke();
      return pen.restore();
    }
    pen.translate(p.x, p.y);
    if (this.kind === "snow" || this.kind === "ember") {
      // A soft edge without the cost of a blur: three discs over each other.
      const shine = this.kind === "ember" ? [4.5, 2.2, 1] : [1.7, 1.25, 0.8];
      const alpha = pen.globalAlpha * (this.kind === "ember" ? 0.75 + 0.25 * Math.sin(p.age * 7 + p.phase) : 1);
      shine.forEach((r, i) => {
        pen.globalAlpha = alpha * [this.kind === "ember" ? 0.1 : 0.16, 0.24, 0.95][i];
        pen.beginPath();
        pen.arc(0, 0, s * r, 0, 6.29);
        pen.fill();
      });
      return pen.restore();
    }
    if (this.kind === "bubble") {
      pen.lineWidth = 1.3;
      pen.beginPath();
      pen.arc(0, 0, s, 0, 6.29);
      pen.stroke();
      pen.fillStyle = "#ffffff";
      pen.globalAlpha *= 0.35;
      pen.fill();
      pen.globalAlpha = Math.min(1, pen.globalAlpha * 2.4);
      pen.beginPath();
      pen.arc(-s * 0.35, -s * 0.38, s * 0.2, 0, 6.29);
      pen.fill();
      return pen.restore();
    }
    pen.rotate(p.turn);
    if (this.kind === "glint") {
      const r = s * Math.sin(Math.PI * (1 - left));
      pen.beginPath();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        const l = i % 2 ? r * 0.13 : r;
        pen.lineTo(Math.cos(a) * l, Math.sin(a) * l);
      }
      pen.fill();
      return pen.restore();
    }
    // Petals, leaves and paper tumble: they get narrow and show their back.
    const face = Math.cos(p.age * 2.6 + p.phase);
    pen.scale(1, Math.abs(face) * 0.85 + 0.15);
    if (this.kind === "paper") pen.fillRect(-s * 0.75, -s * 0.45, s * 1.5, s * 0.9);
    else {
      const w = this.kind === "leaf" ? 0.42 : 0.62;
      pen.beginPath();
      pen.moveTo(-s, 0);
      pen.bezierCurveTo(-s * 0.4, -s * w * 1.5, s * 0.6, -s * w * 1.3, s, 0);
      pen.bezierCurveTo(s * 0.6, s * w * 1.3, -s * 0.4, s * w * 1.5, -s, 0);
      pen.fill();
    }
    pen.fillStyle = face > 0 ? "#ffffff" : "#1a0a10";
    pen.globalAlpha *= 0.18;
    if (this.kind === "paper") pen.fillRect(-s * 0.75, -s * 0.45, s * 1.5, s * 0.9);
    else {
      pen.fill();
      pen.globalAlpha = Math.min(1, pen.globalAlpha * 2);
      pen.fillRect(-s * 0.9, -0.4, s * 1.8, 0.8);
    }
    pen.restore();
  }
}
