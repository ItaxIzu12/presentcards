import {
  AfterViewInit, ChangeDetectorRef, Component, ElementRef, EventEmitter, Input, OnChanges, OnDestroy, Output, ViewChild,
  inject,
} from "@angular/core";
import { HEIGHT, WIDTH, decode, pathOf, store, type Point } from "./ink";

const NIB = 7;

/** A sheet to sign on, with a finger, a mouse or a pen. */
@Component({ selector: "pc-ink-pad", templateUrl: "ink-pad.html" })
export class InkPad implements AfterViewInit, OnChanges, OnDestroy {
  @Input() value = "";
  @Input() label = "";
  @Output() valueChange = new EventEmitter<string>();
  @ViewChild("sheet") sheet!: ElementRef<SVGSVGElement>;
  @ViewChild("live") live!: ElementRef<SVGPathElement>;
  private view = inject(ChangeDetectorRef);
  box = `0 0 ${WIDTH} ${HEIGHT}`;
  strokes: Point[][] = [];
  full = false;
  private sent = "";
  private pointer: number | null = null;
  private pen = false; // a pen was used, so a touch is the hand resting
  private stroke: Point[] = [];
  private listeners = new AbortController();

  path() {
    return pathOf(this.strokes, NIB);
  }
  ngOnChanges() {
    if (this.value === this.sent) return;
    this.sent = this.value;
    this.strokes = decode(this.value);
    this.full = false;
  }
  // Moves are handled outside of templates: drawing must not check the whole
  // editor for changes with every point.
  ngAfterViewInit() {
    const sheet = this.sheet.nativeElement;
    const on = (type: string, handle: (e: PointerEvent) => void) =>
      sheet.addEventListener(type, (e) => handle(e as PointerEvent), { signal: this.listeners.signal });
    on("pointerdown", (e) => {
      if (e.pointerType === "pen") {
        this.pen = true;
        this.drop(); // the hand touched first
      }
      if (this.pointer !== null || e.button || (this.pen && e.pointerType === "touch")) return;
      e.preventDefault();
      this.pointer = e.pointerId;
      sheet.setPointerCapture(e.pointerId);
      this.stroke = [];
      this.add(e);
    });
    on("pointermove", (e) => {
      if (e.pointerId !== this.pointer) return;
      const all = e.getCoalescedEvents?.() ?? [];
      for (const part of all.length ? all : [e]) this.add(part);
    });
    on("pointerup", (e) => {
      if (e.pointerId !== this.pointer) return;
      const next = [...this.strokes, this.stroke];
      this.drop();
      const text = store(next);
      this.full = text === null;
      if (text !== null) this.commit(next, text);
      this.view.markForCheck();
    });
    on("pointercancel", (e) => {
      if (e.pointerId === this.pointer) this.drop();
    });
  }
  ngOnDestroy() {
    this.listeners.abort();
  }
  private drop() {
    this.pointer = null;
    this.live.nativeElement.setAttribute("d", "");
  }
  private add(e: PointerEvent) {
    const box = this.sheet.nativeElement.getBoundingClientRect();
    const fit = (n: number, size: number) => Math.max(0, Math.min(size, n * size));
    const point = [
      fit((e.clientX - box.left) / box.width, WIDTH), fit((e.clientY - box.top) / box.height, HEIGHT),
    ] as const;
    const last = this.stroke[this.stroke.length - 1];
    if (last && Math.hypot(point[0] - last[0], point[1] - last[1]) < 5) return;
    this.stroke.push(point);
    this.live.nativeElement.setAttribute("d", pathOf([this.stroke], NIB));
  }
  private commit(strokes: Point[][], text: string) {
    this.strokes = strokes;
    this.sent = text;
    this.valueChange.emit(text);
  }
  undo() {
    const next = this.strokes.slice(0, -1);
    this.full = false;
    this.commit(next, store(next) ?? "");
  }
  clear() {
    this.full = false;
    this.commit([], "");
  }
}
