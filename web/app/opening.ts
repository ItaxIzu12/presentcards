import { afterNextRender, Component, computed, inject, Injector, input, output, signal } from "@angular/core";
import { birthdayWords } from "./birthday-words";
import { otherScript, sealOf } from "./dates";
import { birthdayFall } from "./designs";
import { Effect, type Fall } from "./effects";
import { Greeting } from "./greeting";
import { nameOnCard } from "./languages";
import { formOf, occasionDesign, wordingOf } from "./occasion-cards";
import { pageWords } from "./page-words";
import type { Card } from "./types";

/**
 * The sealed envelope and the card that comes out of it. The recipients' page
 * shows it, and so does the demo on the start page, which must not promise
 * another opening than the real one. Belongs inside an element with the class
 * "guest"; the movement is in 07-opened-card.css.
 */
@Component({
  selector: "pc-opening",
  imports: [Greeting, Effect],
  templateUrl: "opening.html",
})
export class Opening {
  p = input.required<Card>();
  opened = output<void>();
  nameOnCard = nameOnCard;
  otherScript = otherScript;
  phase = signal<"closed" | "opening" | "open">("closed");
  /** Set once the drawing has built itself up far enough. */
  effect = signal(false);

  constructor() {
    afterNextRender(() => this.warm(), { injector: inject(Injector) });
  }
  seal = computed(() => sealOf(this.p().name));
  trim = computed(() => (this.p().kind ? "trim-" + occasionDesign(this.p().theme).trim : ""));
  /** What drifts across the page. Nothing for a day that may be a sad one. */
  fall = computed((): Fall | "" => {
    const p = this.p();
    if (p.kind === "custom") return "";
    return p.kind ? occasionDesign(p.theme).fall : birthdayFall(p.theme);
  });
  /** The words on the envelope, in the language of the card. */
  text = computed(() => {
    const p = this.p();
    const { open } = pageWords[p.language ?? "de"] ?? pageWords.de;
    const form = formOf(p.kind ?? "birthday", p.language, { plural: p.plural, formal: p.formal });
    return {
      open: typeof open === "string" ? open : open[form === "formal" ? 2 : form === "several" ? 1 : 0],
      envelope: (p.kind ? wordingOf(p.kind, p.language, p) : birthdayWords(p.language, p)).envelope,
    };
  });

  /**
   * Browsers fetch fonts and paper only for what is visible, so the hidden card
   * would get them after the tap and change its handwriting in plain sight.
   */
  private warm() {
    const card = document.querySelector<HTMLElement>(".guest .greeting");
    if (!card) return;
    const text = document.createTreeWalker(card, NodeFilter.SHOW_TEXT);
    const wanted = new Map<string, string>();
    while (text.nextNode()) {
      const words = text.currentNode.textContent!.trim();
      if (!words) continue;
      const { fontStyle, fontWeight, fontFamily } = getComputedStyle(text.currentNode.parentElement!);
      const font = `${fontStyle} ${fontWeight} 20px ${fontFamily}`;
      wanted.set(font, (wanted.get(font) ?? "") + words);
    }
    for (const [font, words] of wanted) document.fonts.load(font, words).catch(() => {});
    new Image().src = "/paper.webp";
  }

  private changed = 0;
  openCard() {
    // A second tap skips the rest of the envelope. An accidental double tap
    // right at the start does not.
    if (this.phase() === "opening") {
      if (Date.now() - this.changed > 1200) this.revealCard();
      return;
    }
    this.changed = Date.now();
    this.phase.set("opening");
    // Matches the end of the envelope sequence in 07-opened-card.css.
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    setTimeout(() => this.revealCard(), calm ? 500 : 2900);
  }
  /** Tapping the card shows all of it at once, for everyone in a hurry. */
  finish() {
    // Not with the tap that was still meant for the envelope.
    if (Date.now() - this.changed < 1000) return;
    const scene = document.querySelector(".guest pc-scene");
    scene?.classList.add("seen");
    scene?.dispatchEvent(new Event("finish"));
    document
      .querySelector(".guest .greeting")
      ?.getAnimations({ subtree: true })
      .forEach((animation) => animation.finish());
  }
  revealCard() {
    if (this.phase() === "open") return;
    this.changed = Date.now();
    this.phase.set("open");
    // When the drawing stands and the words are there to be read.
    setTimeout(() => this.effect.set(true), 7000);
    this.opened.emit();
    setTimeout(() =>
      document
        .querySelector<HTMLElement>(".guest .greeting")
        ?.focus({ preventScroll: true }),
    );
  }
}
