import { Component, Input, inject, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import type { Person } from "./types";
import { occasions } from "../wishes";

type Text = { headline: string; message: string };

/** Text templates by occasion and tone, three variants each. */
@Component({
  selector: "pc-library",
  imports: [FormsModule],
  templateUrl: "library.html",
})
export class Library {
  app = inject(APP);
  @Input() p: Person | null = null;
  apply = output<Text>();
  occasions = occasions;
  occasion = 0;
  tone = 0;
  choice = 0;
  get wishes() {
    return occasions[this.occasion].groups;
  }
  get example() {
    return this.wishes[this.tone].texts[this.choice];
  }
  selectOccasion(i: number) {
    this.occasion = i;
    this.tone = 0;
    this.choice = 0;
  }
  async copyWish() {
    try {
      await navigator.clipboard.writeText(
        this.example.headline + "\n\n" + this.example.message,
      );
      this.app.info.set("Text kopiert.");
    } catch {
      this.app.error.set("Bitte markiere den Text und kopiere ihn manuell.");
    }
  }
}
