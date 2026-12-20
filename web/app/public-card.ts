import { Component, inject, signal } from "@angular/core";
import { APP } from "./app-ref";
import { celebration } from "./designs";
import { initials } from "./dates";
import { Greeting } from "./greeting";
import { CardSymbol } from "./symbols";

/** What a recipient sees: the envelope, then the opened card. */
@Component({
  selector: "pc-public-card",
  imports: [Greeting, CardSymbol],
  templateUrl: "public-card.html",
})
export class PublicCard {
  app = inject(APP);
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
    void this.app
      .api("card-interest", { link: location.hash.slice(3) })
      .catch(() => {});
  }
}
