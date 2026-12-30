import { afterNextRender, Component, computed, createComponent, ElementRef, EnvironmentInjector, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { designs } from "./designs";
import { Greeting } from "./greeting";
import { kindLanguages, languageName, unchecked } from "./language-names";
import { birthdayLanguages, langTag, type Language } from "./languages";
import { kindOf, occasionDesign, wordingOf, type OccasionKind } from "./occasion-cards";
import { birthdayWords } from "./birthday-words";
import { Opening } from "./opening";
import { Scene } from "./scene";
import type { Card } from "./types";
import { birthdayTexts } from "../birthday-library";
import { textsFor } from "../occasion-library";

type Moment = "birthday" | OccasionKind;
/** Enough to show the range. All of them are listed further down on the page. */
const moments: Moment[] = ["birthday", "wedding", "christmas", "silvester", "valentine", "mothersday", "chunjie"];
/** What the cut-out shows one after the other: an occasion and one of its drawings. */
const days = (
  [
    ["christmas", "fir"],
    ["silvester", "sparkler"],
    ["chunjie", "papercut"],
    ["valentine", "redthread"],
    ["mothersday", "peony"],
    ["wedding", "lantern"],
  ] as const
).map(([id, theme]) => ({ id, theme, title: kindOf(id).title, motif: occasionDesign(theme).title }));

/**
 * The upper part of the start page: the promise, a card to try out and the
 * other occasions, all drawn by the same code as the real cards. Nothing typed
 * here leaves the page. The rest of the page is plain HTML in public/index.html, together with
 * a copy of the headline for the time until this has loaded; check-site.mjs
 * keeps the two in step.
 */
@Component({
  selector: "pc-landing",
  imports: [FormsModule, Greeting, Opening, Scene],
  templateUrl: "landing.html",
})
export class Landing {
  app = inject(APP);
  langTag = langTag;
  languageName = languageName;

  constructor() {
    // The part about time zones is written in index.html. Only its drawing comes from here.
    const injector = inject(EnvironmentInjector);
    afterNextRender(() => {
      const hostElement = document.querySelector(".zones pc-scene");
      if (!hostElement || hostElement.childElementCount) return;
      const scene = createComponent(Scene, { environmentInjector: injector, hostElement });
      scene.setInput("theme", "twowindows");
      scene.setInput("crop", true);
      scene.changeDetectorRef.detectChanges();
    });
  }

  /** On a phone the card stays above the field someone types in, see .demo-card. Once more when the keyboard is up, and when the card grows or shrinks with the words. */
  uncover({ target }: FocusEvent) {
    const field = target as HTMLElement;
    if (!field.matches("input, textarea")) return;
    const move = () => document.activeElement === field && field.scrollIntoView({ block: "nearest" });
    move();
    visualViewport?.addEventListener("resize", move, { once: true });
    const watch = new ResizeObserver(move);
    watch.observe(document.querySelector(".demo-card")!);
    field.addEventListener("blur", () => watch.disconnect(), { once: true });
  }

  days = days;
  /** The drawing in the cut-out, after the one it pushes away. */
  drawn = signal([days[0]!]);
  day = computed(() => this.drawn().at(-1)!);
  show(day: (typeof days)[number]) {
    if (day !== this.day()) this.drawn.set([this.day(), day]);
  }

  moments = moments.map((id) => ({ id, title: id === "birthday" ? "Geburtstag" : kindOf(id).title }));
  moment = signal<Moment>("birthday");
  private kind = computed(() => {
    const moment = this.moment();
    return moment === "birthday" ? undefined : moment;
  });
  name = signal("Clara");
  sender = signal("Jonas");
  language = signal<Language>("de");
  private design = signal("rose");
  /** What the visitor wrote. It stays when the occasion or the language changes. */
  private own = signal<string | null>(null);
  /** Which template stands on the card. 0 is the text of a card nobody wrote anything on. */
  private suggested = signal(0);

  designs = computed(() => {
    const kind = this.kind();
    return kind
      ? kindOf(kind).designs.map((id) => ({ id, title: occasionDesign(id).title }))
      : ["rose", "onyx", "bordeaux", "champagne", "sage", "sea"].map((id) => designs.find((d) => d.id === id)!);
  });
  theme = computed(() => (this.designs().find((d) => d.id === this.design()) ?? this.designs()[0]!).id);
  languages = computed(() => {
    const kind = this.kind();
    return kind ? kindLanguages(kindOf(kind)) : birthdayLanguages;
  });
  spoken = computed(() => (this.languages().includes(this.language()) ? this.language() : "de"));
  unchecked = computed(() => unchecked.includes(this.spoken()));
  private texts = computed(() => {
    const kind = this.kind();
    const language = this.spoken();
    const words = kind ? wordingOf(kind, language) : birthdayWords(language);
    const [topic] = kind ? textsFor(kind, language, {}).topics : birthdayTexts(language);
    return [{ headline: words.headline, message: words.message }, ...topic!.groups.flatMap((g) => g.texts)];
  });
  private text = computed(() => this.texts()[this.suggested() % this.texts().length]!);
  message = computed(() => this.own() ?? this.text().message);
  written = computed(() => this.own() !== null);
  card = computed<Card>(() => ({
    kind: this.kind(),
    theme: this.theme(),
    language: this.spoken(),
    name: this.name(),
    headline: this.text().headline,
    message: this.message(),
    senders: this.sender().trim() ? [{ name: this.sender(), style: "vibes", drawing: "" }] : [],
  }));

  pickMoment(moment: Moment) {
    this.moment.set(moment);
    this.suggested.set(0);
    this.keep();
  }
  pickDesign(id: string) {
    this.design.set(id);
    this.keep();
  }
  pickLanguage(language: Language) {
    this.language.set(language);
    this.suggested.set(0);
    this.keep();
  }
  write(message: string) {
    this.own.set(message);
    this.keep();
  }
  /** Replaces what is there, so it is only ever done on request. */
  suggest() {
    if (this.written()) this.own.set(null);
    else this.suggested.update((n) => n + 1);
    this.keep();
  }
  /** For someone with an invitation: the card is waiting in the editor after signing up. */
  keep() {
    this.app.tried = this.card();
  }

  // The card as its recipient gets it, over the whole screen.
  private stage = viewChild.required<ElementRef<HTMLDialogElement>>("stage");
  showing = signal<Card | null>(null);
  opened = signal(false);
  /** What lies in the envelope on the first screen, whatever the visitor wrote below. */
  example = this.card();
  open(card: Card) {
    this.opened.set(false);
    this.showing.set(card);
    this.stage().nativeElement.showModal();
  }
  revealed() {
    this.opened.set(true);
    this.stage().nativeElement.scrollTop = 0;
  }
}
