import { Component, signal } from "@angular/core";
import { celebration } from "./designs";
import { initials } from "./dates";
import { Greeting } from "./greeting";
import { CardSymbol } from "./symbols";
import type { Person } from "./types";

/**
 * The recipients' page, started by card.ts: the envelope, then the opened
 * card. Independent of main.ts, which recipients never load.
 */
@Component({
  selector: "pc-root",
  imports: [Greeting, CardSymbol],
  templateUrl: "public-card.html",
})
export class PublicCard {
  card = signal<Person | null>(null);
  error = signal("");
  celebration = celebration;
  initials = initials;
  phase = signal<"closed" | "opening" | "open">("closed");
  // Confetti for the opened card: fixed pseudo-random spread so every
  // visit looks the same and nothing depends on Math.random.
  confetti = Array.from({ length: 36 }, (_, i) => ({
    x: ((i * 37 + 11) % 100) + "%",
    delay: (((i * 7) % 12) * 0.12).toFixed(2) + "s",
    duration: (4.2 + ((i * 13) % 10) * 0.22).toFixed(2) + "s",
    turn: ((i * 53) % 360) + "deg",
    sway: ((i * 29) % 40) - 20 + "vw",
    kind: ["strip", "dot", "square"][i % 3] + " tone" + (i % 4),
  }));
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
    });
    if (!res.ok) throw Error("HTTP " + res.status);
    return res.json();
  }
  private async loadCard() {
    try {
      this.csrf = (await this.api("csrf")).csrf;
      const p = await this.api("card", { link: location.hash.slice(3) });
      this.card.set(p);
      const expire = () => {
        if (Date.now() >= Date.parse(p.expires)) {
          this.card.set(null);
          this.error.set("Diese Karte ist abgelaufen.");
        }
      };
      setTimeout(expire, Math.max(0, Date.parse(p.expires) - Date.now() + 100));
      document.addEventListener("visibilitychange", expire);
    } catch {
      this.error.set("Diese Karte ist gerade nicht verfügbar.");
    }
  }

  openCard() {
    if (this.phase() !== "closed") return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      return this.revealCard();
    this.phase.set("opening");
    // Matches the end of the envelope sequence in the styles (3.9s).
    setTimeout(() => this.revealCard(), 3900);
  }
  revealCard() {
    this.phase.set("open");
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
