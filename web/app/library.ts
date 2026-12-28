import { Component, Input, OnChanges, SimpleChanges, inject, output } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { fitting, rememberStyle, startOf } from "./fitting";
import type { RelationKind } from "./relations";
import type { Card } from "./types";
import type { Topic } from "../occasion-texts";

type Text = { headline: string; message: string };

/** Text templates by tone, usually three variants each, those that fit the relation first and alone. */
@Component({
  selector: "pc-library",
  imports: [FormsModule],
  templateUrl: "library.html",
})
export class Library implements OnChanges {
  app = inject(APP);
  @Input({ required: true }) p!: Pick<Card, "headline" | "message">;
  @Input({ required: true, alias: "topics" }) all!: Topic[];
  /** How the account knows the recipient, if it said so. */
  @Input() relation: RelationKind | "" = "";
  /** Of the texts, not of the app: for browsers and screen readers. */
  @Input() lang = "de";
  @Input() topicLabel = "Für wen";
  /** The topic to begin with, where there is one of this name. */
  @Input() start = "";
  apply = output<Text>();
  /** Someone wants to see the others as well. */
  everything = false;
  topic = 0;
  get topics() {
    return this.everything ? this.all : fitting(this.all, this.relation);
  }
  hidden() {
    const count = (topics: Topic[]) => topics.reduce((n, t) => n + t.groups.length, 0);
    return count(this.all) > count(fitting(this.all, this.relation));
  }
  showAll(all: boolean) {
    this.everything = all;
    this.begin();
  }
  tone = 0;
  choice = 0;
  get wishes() {
    return this.topics[this.topic].groups;
  }
  get example() {
    return this.wishes[this.tone].texts[this.choice];
  }
  ngOnChanges(changes: SimpleChanges) {
    if (changes["relation"]) this.everything = false;
    if (changes["all"] || changes["start"] || changes["relation"]) this.begin();
  }
  private begin() {
    this.selectTopic(Math.max(0, this.topics.findIndex((t) => t.name === this.start)));
  }
  selectTopic(i: number) {
    this.topic = i;
    this.tone = startOf(this.wishes, this.relation);
    this.choice = 0;
  }
  use() {
    rememberStyle(this.wishes[this.tone].tone);
    this.apply.emit(this.example);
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
