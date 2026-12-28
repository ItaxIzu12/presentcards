import { afterNextRender, Component, inject, Injector, signal } from "@angular/core";
import { birthdayWords } from "./birthday-words";
import { birthdayFall } from "./designs";
import { otherScript, sealOf } from "./dates";
import { Effect, type Fall } from "./effects";
import { Greeting } from "./greeting";
import { langTag, occasionDesign, wordingOf } from "./occasion-cards";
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
  error = signal("");
  /** What the reader can do about it. */
  hint = signal("");
  /** Only the connection failed, so another attempt may help. */
  again = signal(false);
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
    const english = p.language === "en";
    if (p.language === "zh")
      return {
        envelope: wordingOf(p.kind!, "zh").envelope,
        open: "打开贺卡",
        sent: "由 Sealday 寄出。",
        about: "Sealday 帮人们记住重要的日子，并把祝福做成这样一张贺卡。",
        privacy: "隐私说明（德语）",
        imprint: "网站信息（德语）",
        wish: "", thanks: "", // only below birthday cards, which are not in Chinese
      };
    return {
      envelope: p.kind
        ? wordingOf(p.kind, p.language).envelope
        : birthdayWords(p.language, p).envelope,
      open: english ? "Open your card" : p.formal ? "Ihre Karte öffnen" : p.plural ? "Eure Karte öffnen" : "Deine Karte öffnen",
      sent: english ? "Sent with Sealday." : "Mit Sealday verschickt.",
      about: !p.kind
        ? english
          ? "Sealday reminds people of the birthdays of those they care about, and turns them into a card like this one."
          : `Sealday erinnert an die Geburtstage der Menschen, die ${p.formal ? "Ihnen" : p.plural ? "euch" : "dir"} wichtig sind, und macht daraus eine Karte wie diese.`
        : english
          ? "Sealday reminds people of the days that matter to someone they care about, and turns them into a card like this one."
          : "Sealday erinnert an die Tage, die Menschen wichtig sind, und macht daraus eine Karte wie diese.",
      privacy: english ? "Privacy (German)" : "Datenschutz",
      imprint: english ? "Legal notice (German)" : "Impressum",
      wish: english ? "I'd like to use Sealday too" : "Ich möchte Sealday auch nutzen",
      thanks: english
        ? "Good to hear. Sealday is in a small, private test right now. Tell the person who sent you the card, they can ask for an invitation for you. Only a number is counted, nothing about you is stored."
        : "Schön. Sealday ist gerade in einem kleinen, privaten Test. " +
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
    if (location.hash.startsWith("#c/")) void this.loadCard();
    else
      this.error.set(
        "Öffne bitte den vollständigen Grußkartenlink, den du erhalten hast.",
      );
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
      document.documentElement.lang = langTag(p.language);
      const expire = () => {
        if (Date.now() >= Date.parse(p.expires)) {
          this.card.set(null);
          this.error.set("Diese Karte ist abgelaufen.");
        }
      };
      setTimeout(expire, Math.max(0, Date.parse(p.expires) - Date.now() + 100));
      document.addEventListener("visibilitychange", expire);
    } catch (e) {
      if (e instanceof Refused && [400, 404].includes(e.status)) {
        // Too early, over, withdrawn or mistyped: the server never says which.
        this.error.set("Diese Karte ist gerade nicht verfügbar.");
        this.hint.set(
          "Karten lassen sich nur rund um ihren Tag öffnen. Vielleicht ist es noch zu früh, oder der Tag ist schon vorbei. Sonst hilft die Person weiter, die den Link geschickt hat.",
        );
      } else {
        this.error.set("Die Karte konnte nicht geladen werden.");
        this.hint.set("Vielleicht ist die Verbindung unterbrochen.");
        this.again.set(true);
      }
    }
  }
  retry() {
    this.error.set("");
    this.hint.set("");
    this.again.set(false);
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
