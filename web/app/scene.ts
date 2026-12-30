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
@Component({ selector: "pc-scene", template: "" })
export class Scene implements OnChanges, AfterViewInit, OnDestroy {
  @Input({ required: true }) theme = "";
  /** Of the Chinese year, for the one drawing that shows its sign. */
  @Input() animal?: string;
  /** Fills its box and cuts off the sides, for the small cards in the editors. */
  @Input({ transform: booleanAttribute }) crop = false;
  private host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private observer?: IntersectionObserver;

  /** On a phone the drawing may lie below the words: it waits to be seen. */
  ngAfterViewInit() {
    if (!this.host.closest(".guest")) return;
    this.observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        this.host.classList.add("seen");
        this.observer?.disconnect();
      },
      { threshold: 0.35 },
    );
    this.observer.observe(this.host);
  }
  ngOnDestroy() {
    this.observer?.disconnect();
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
    this.host.replaceChildren(create(svg, id));
  }
}

function create({ tag, attrs, children, vars }: El, id: string): SVGElement {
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
  el.append(...children.map((child) => create(child, id)));
  return el;
}
