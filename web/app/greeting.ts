import { Component, Input } from "@angular/core";
import { layoutOf } from "./designs";
import { otherScript } from "./dates";
import { ink } from "./ink";
import { animalYear, langTag, wordingOf } from "./occasion-cards";
import { Scene } from "./scene";
import type { Card, Sender } from "./types";

/**
 * The card itself, used on the public page, in the editors and previews.
 * Birthdays and occasions share this one renderer; what differs is the
 * wording; drawing, composition and typeface belong to the design.
 */
@Component({
  selector: "article[pcGreeting]",
  imports: [Scene],
  templateUrl: "greeting.html",
  host: {
    "[class]": "'greeting ' + p.theme",
    "[attr.data-occasion]": "p.kind ?? null",
    "[attr.data-layout]": "layoutOf(p.theme)",
    "[attr.lang]": "p.language ? langTag(p.language) : null",
  },
})
export class Greeting {
  @Input({ required: true }) p!: Card;
  layoutOf = layoutOf;
  otherScript = otherScript;
  langTag = langTag;
  /** "Jahr der Ziege", on cards for Chinese New Year. */
  year() {
    return animalYear(this.p.animal, this.p.language);
  }
  /** Unfinished rows in an editor stay away; a server without senders sends only the text. */
  signers() {
    const { senders, signature } = this.p;
    const list: Sender[] = senders ?? (signature ? [{ name: signature, style: "vibes", drawing: "" }] : []);
    return list
      .map((s) => ({
        name: s.name.trim(),
        style: s.style === "drawn" ? "vibes" : s.style,
        ink: s.style === "drawn" ? ink(s.drawing, list.length > 1) : null,
      }))
      .filter((s) => s.name || s.ink);
  }
  /** Stands in for every part of the card the sender left empty. */
  wording() {
    return this.p.kind
      ? wordingOf(this.p.kind, this.p.language, this.p)
      : {
          headline: "Alles Liebe zum Geburtstag",
          message:
            "Ich denke heute an dich und wünsche dir einen wunderschönen Tag. Für dein neues Lebensjahr Gesundheit, Glück und ganz viel Freude.",
          closing: "Von Herzen",
        };
  }
}
