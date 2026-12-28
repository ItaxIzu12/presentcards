import { afterNextRender, Component, inject, Injector, signal } from "@angular/core";
import { birthdayWords } from "./birthday-words";
import { birthdayFall } from "./designs";
import { otherScript, sealOf } from "./dates";
import { Effect, type Fall } from "./effects";
import { Greeting } from "./greeting";
import { langTag, nameOnCard, readerLanguage, type Language } from "./languages";
import { formOf, occasionDesign, wordingOf } from "./occasion-cards";
import { pageWords } from "./page-words";
import type { Card } from "./types";

/** An answer of the server, as opposed to a failing connection. */
class Refused extends Error {
  constructor(readonly status: number) {
    super("HTTP " + status);
  }
}

/**
 * The recipients' page, started by card.ts: the envelope, then the opened
 * card. Independent of main.ts, which recipients never load.
 */
@Component({
  selector: "pc-root",
  imports: [Greeting, Effect],
  templateUrl: "public-card.html",
})
export class PublicCard {
  card = signal<Card | null>(null);
  /** What went wrong. The connection is the only thing another attempt may help with. */
  problem = signal<"" | "incomplete" | "expired" | "unavailable" | "failed">("");
  /** Of the page: the reader's browser decides until the card is there. */
  language = signal<Language>("de");
  page() {
    return pageWords[this.language()] ?? pageWords.de;
  }
  hint() {
    const problem = this.problem();
    return problem === "unavailable" ? this.page().unavailableHint : problem === "failed" ? this.page().failedHint : "";
  }
  private speak(language: Language) {
    this.language.set(language);
    document.documentElement.lang = langTag(language);
    document.title = this.page().title + " · Sealday";
  }
  nameOnCard = nameOnCard;
  private injector = inject(Injector);
  seal(p: Card) {
    return sealOf(p.name);
  }
  trim(p: Card) {
    return p.kind ? "trim-" + occasionDesign(p.theme).trim : "";
  }
  /** What drifts across the page. Nothing for a day that may be a sad one. */
  fall(p: Card): Fall | "" {
    if (p.kind === "custom") return "";
    return p.kind ? occasionDesign(p.theme).fall : birthdayFall(p.theme);
  }
  /** The words around the card, in the language of the card. */
  words(p: Card) {
    const page = this.page();
    const form = formOf(p.kind ?? "birthday", p.language, { plural: p.plural, formal: p.formal });
    const open = typeof page.open === "string" ? page.open : page.open[form === "formal" ? 2 : form === "several" ? 1 : 0];
    const envelope = (p.kind ? wordingOf(p.kind, p.language, p) : birthdayWords(p.language, p)).envelope;
    return { ...page, open, envelope, ...(p.kind ? {} : this.invitation(p)) };
  }
  /**
   * Below birthday cards, for those who would like to use Sealday as well.
   * Only in the languages someone can answer in: the app itself is German.
   */
  private invitation(p: Card): { about?: string; wish?: string; thanks?: string } {
    if (this.language() === "en")
      return {
        about: "Sealday reminds people of the birthdays of those they care about, and turns them into a card like this one.",
        wish: "I'd like to use Sealday too",
        thanks:
          "Good to hear. Sealday is in a small, private test right now. Tell the person who sent you the card, they can ask for an invitation for you. Only a number is counted, nothing about you is stored.",
      };
    if (this.language() !== "de") return {};
    return {
      about: `Sealday erinnert an die Geburtstage der Menschen, die ${p.formal ? "Ihnen" : p.plural ? "euch" : "dir"} wichtig sind, und macht daraus eine Karte wie diese.`,
      wish: "Ich möchte Sealday auch nutzen",
      thanks:
        "Schön. Sealday ist gerade in einem kleinen, privaten Test. " +
        (p.formal
          ? "Sagen Sie der Person, die Ihnen die Karte geschickt hat, Bescheid, sie kann eine Einladung für Sie anfragen. Gespeichert wird dabei nur ein Zähler, nichts über Sie."
          : p.plural
            ? "Sagt der Person, die euch die Karte geschickt hat, Bescheid, sie kann eine Einladung für euch anfragen. Gespeichert wird dabei nur ein Zähler, nichts über euch."
            : "Sag der Person, die dir die Karte geschickt hat, Bescheid, sie kann eine Einladung für dich anfragen. Gespeichert wird dabei nur ein Zähler, nichts über dich."),
    };
  }
  otherScript = otherScript;
  phase = signal<"closed" | "opening" | "open">("closed");
  /** Set once the drawing has built itself up far enough. */
  effect = signal(false);
  constructor() {
    addEventListener("hashchange", () => location.reload());
    addEventListener("pageshow", (e) => {
      if (e.persisted) location.reload();
    });
    this.speak(readerLanguage());
    if (location.hash.startsWith("#c/")) void this.loadCard();
    else this.problem.set("incomplete");
  }
  focusContent() {
    document.getElementById("content")?.focus();
  }

  private csrf = "";
  private async api(op: string, data?: unknown) {
    const res = await fetch("/api/" + op, {
      method: data ? "POST" : "GET",
      headers: { "Content-Type": "application/json", "X-CSRFToken": this.csrf },
      body: JSON.stringify(data),
      cache: "no-store",
      // A connection that hangs should end in a message, not in endless waiting.
      signal: AbortSignal.timeout?.(20_000),
    });
    if (!res.ok) throw new Refused(res.status);
    return res.json();
  }
  private async loadCard() {
    try {
      this.csrf = (await this.api("csrf")).csrf;
      const p = await this.api("card", { link: location.hash.slice(3) });
      this.card.set(p);
      afterNextRender(() => this.warm(), { injector: this.injector });
      this.speak(p.language ?? "de");
      const expire = () => {
        if (Date.now() >= Date.parse(p.expires)) {
          this.card.set(null);
          this.problem.set("expired");
        }
      };
      setTimeout(expire, Math.max(0, Date.parse(p.expires) - Date.now() + 100));
      document.addEventListener("visibilitychange", expire);
    } catch (e) {
      if (e instanceof Refused && [400, 404].includes(e.status)) {
        // Too early, over, withdrawn or mistyped: the server never says which.
        this.problem.set("unavailable");
      } else this.problem.set("failed");
    }
  }
  retry() {
    this.problem.set("");
    // The button is gone now; the keyboard goes on from here.
    this.focusContent();
    void this.loadCard();
  }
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
    document.querySelector(".guest pc-scene")?.classList.add("seen");
    document
      .querySelector(".guest .greeting")
      ?.getAnimations({ subtree: true })
      .forEach((animation) => animation.finish());
  }
  revealCard() {
    if (this.phase() === "open") return;
    this.changed = Date.now();
    this.phase.set("open");
    setTimeout(() => this.effect.set(true), 1500);
    window.scrollTo(0, 0);
    setTimeout(() =>
      document
        .querySelector<HTMLElement>(".guest .greeting")
        ?.focus({ preventScroll: true }),
    );
  }
  // Recipients can say they would like to use Sealday too; counted once per card.
  interested = signal(false);
  showInterest() {
    this.interested.set(true);
    void this.api("card-interest", { link: location.hash.slice(3) }).catch(
      () => {},
    );
  }
}
