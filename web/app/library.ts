import { Component, Input, OnChanges, SimpleChanges, inject, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import type { Card } from "./types";
import { birthdayTopics, type Group } from "../wishes";

type Text = { headline: string; message: string };

/** Text templates by tone, usually three variants each. Birthday texts unless told otherwise. */
@Component({
  selector: "pc-library",
  imports: [FormsModule],
  templateUrl: "library.html",
})
export class Library implements OnChanges {
  app = inject(APP);
  @Input({ required: true }) p!: Pick<Card, "headline" | "message">;
  @Input() topics: { name: string; groups: Group[] }[] = birthdayTopics;
  @Input() topicLabel = "Für wen";
  /** The topic to begin with, where there is one of this name. */
  @Input() start = "";
  apply = output<Text>();
  topic = 0;
  tone = 0;
  choice = 0;
  get wishes() {
    return this.topics[this.topic].groups;
  }
  get example() {
    return this.wishes[this.tone].texts[this.choice];
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes["topics"] || changes["start"])
      this.selectTopic(Math.max(0, this.topics.findIndex((t) => t.name === this.start)));
  }
  selectTopic(i: number) {
    this.topic = i;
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
