import { Component, signal } from "@angular/core";
import { langTag, readerLanguage, type Language } from "./languages";
import { Opening } from "./opening";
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
  imports: [Opening],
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
  /**
   * Below birthday cards, for those who would like to use Sealday as well.
   * Only in the languages someone can answer in: the app itself is German.
   */
  invitation(p: Card): { about?: string; wish?: string; thanks?: string } {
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
  opened = signal(false);
  showOpened() {
    this.opened.set(true);
    window.scrollTo(0, 0);
  }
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
  // Recipients can say they would like to use Sealday too; counted once per card.
  interested = signal(false);
  showInterest() {
    this.interested.set(true);
    void this.api("card-interest", { link: location.hash.slice(3) }).catch(
      () => {},
    );
  }
}
