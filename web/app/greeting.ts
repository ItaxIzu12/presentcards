import { Component, Input } from "@angular/core";
import { celebration, designName, layoutOf } from "./designs";
import { otherScript } from "./dates";
import { kindOf, occasionDesign } from "./occasion-cards";
import { CardSymbol, Motif, OccasionMotif } from "./symbols";
import type { Card } from "./types";

/**
 * The card itself, used on the public page, in the editors and previews.
 * Birthdays and occasions share this one renderer; what differs is the
 * wording, the drawing and, through data-occasion, the typography.
 */
@Component({
  selector: "article[pcGreeting]",
  imports: [Motif, OccasionMotif, CardSymbol],
  templateUrl: "greeting.html",
  host: {
    "[class]": "'greeting ' + p.theme",
    "[attr.data-celebration]": "symbol()",
    "[attr.data-occasion]": "p.kind ?? null",
    "[attr.data-layout]": "layoutOf(p.theme)",
    "[attr.lang]": "p.language ?? null",
  },
})
export class Greeting {
  @Input({ required: true }) p!: Card;
  designName = designName;
  layoutOf = layoutOf;
  otherScript = otherScript;
  symbol() {
    return this.p.kind
      ? occasionDesign(this.p.theme).symbol
      : celebration(this.p.theme);
  }
  /** Stands in for every part of the card the sender left empty. */
  wording() {
    return this.p.kind
      ? kindOf(this.p.kind).wording[this.p.language ?? "de"]
      : {
          headline: "Alles Liebe zum Geburtstag",
          message:
            "Ich denke heute an dich und wünsche dir einen Geburtstag ganz nach deinem Geschmack. Für das neue Lebensjahr wünsche ich dir Menschen, bei denen du einfach du selbst sein kannst.",
          closing: "Von Herzen",
        };
  }
}
