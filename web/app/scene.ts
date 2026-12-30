import { booleanAttribute, Component, ElementRef, inject, Input, type AfterViewInit, type OnChanges, type OnDestroy } from "@angular/core";
import { birthdays } from "./artwork/birthdays";
import { grand } from "./artwork/grand";
import { festive } from "./artwork/festive";
import { life } from "./artwork/life";
import { type Drawing, type El, h, Kit } from "./artwork/kit";
import { world } from "./artwork/world";
import { animalSign } from "./occasion-cards";

const drawings: Record<string, Drawing> = { ...birthdays, ...festive, ...life, ...world, ...grand };
let count = 0;

/**
 * The drawing of a card, built from the parts in artwork/. It runs to the edge
 * of the card; where it sits is decided by layoutOf(). Parts carry the class
 * "act" and a movement that only the recipients' page plays (07-opened-card.css).
 */
@Component({ selector: "pc-scene", template: "", host: { "(finish)": "finish()" } })
export class Scene implements OnChanges, AfterViewInit, OnDestroy {
  @Input({ required: true }) theme = "";
  /** Of the Chinese year, for the one drawing that shows its sign. */
  @Input() animal?: string;
  /** Fills its box and cuts off the sides, for the small cards in the editors. */
  @Input({ transform: booleanAttribute }) crop = false;
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private observer?: IntersectionObserver;
  /** Parts that are drawn anew for every frame, with their elements. */
  private live: Live[] = [];
  private frame = 0;

  /** On a phone the drawing may lie below the words: it waits to be seen. */
  ngAfterViewInit() {
    if (!this.host.closest(".guest")) return;
    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.host.classList.add("seen");
        this.observer?.disconnect();
        this.perform();
      },
      { threshold: 0.35 },
    );
    this.observer.observe(this.host);
  }
  ngOnDestroy() {
    this.observer?.disconnect();
    cancelAnimationFrame(this.frame);
  }

  private perform() {
    let time = 0;
    let last = performance.now();
    const step = (now: number) => {
      // A tab in the background gets no frames; it goes on where it was.
      time += Math.min(0.1, Math.max(0, now - last) / 1000);
      last = now;
      this.live = this.live.filter((part) => {
        const t = time - part.play.at;
        if (t > 0) redraw(part, Math.min(t, part.play.seconds));
        return t < part.play.seconds;
      });
      if (this.live.length) this.frame = requestAnimationFrame(step);
    };
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(step);
  }
  /** Shows the finished drawing at once. */
  finish() {
    cancelAnimationFrame(this.frame);
    for (const part of this.live) redraw(part, part.play.seconds);
    this.live = [];
  }

  ngOnChanges() {
    const drawing = drawings[this.theme];
    if (!drawing) return this.host.replaceChildren();
    // Gradients are found by id, and an editor shows many cards at once.
    const id = "a" + ++count + "-";
    const kit = new Kit();
    const parts = drawing.draw(kit, animalSign(this.animal));
    for (const [name, def] of kit.defs) def.attrs["id"] = id + name;
    const svg = h(
      "svg",
      { viewBox: `0 0 ${drawing.width ?? 400} ${drawing.height}`, "aria-hidden": "true", ...(this.crop ? { preserveAspectRatio: "xMidYMid slice" } : {}) },
      h("defs", {}, ...kit.defs.values()),
      ...parts,
    );
    const moving = !!this.host.closest(".guest") && !matchMedia("(prefers-reduced-motion: reduce)").matches;
    this.live = [];
    this.host.replaceChildren(create(svg, id, moving ? this.live : null));
    for (const part of this.live) redraw(part, 0);
    if (this.host.classList.contains("seen")) this.perform();
  }
}

type Live = { el: SVGElement; last: El; play: NonNullable<El["play"]> };
function redraw(part: Live, t: number) {
  const next = part.play.frame(t);
  change(part.el, part.last, next);
  part.last = next;
}
/** Only what differs is written. Parts that ride along unchanged are not listed in a frame. */
function change(el: Element, last: El, next: El) {
  for (const [name, value] of Object.entries(next.attrs))
    if (value !== last.attrs[name] && !String(value).startsWith("@")) el.setAttribute(name, String(value));
  next.children.forEach((child, i) => change(el.children[i]!, last.children[i]!, child));
}

function create(part: El, id: string, live: Live[] | null): SVGElement {
  const { tag, attrs, children, vars, play } = part;
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (name === "text") {
      el.textContent = String(value);
      continue;
    }
    const text = String(value);
    el.setAttribute(name, text.startsWith("@") ? `url(#${id}${text.slice(1)})` : text);
  }
  // Set as properties: the content security policy allows no style attributes.
  for (const [name, value] of Object.entries(vars ?? {})) el.style.setProperty(name, value);
  el.append(...children.map((child) => create(child, id, live)));
  if (play) live?.push({ el, last: part, play });
  return el;
}
