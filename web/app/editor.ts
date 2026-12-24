import { Component, Input, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import {
  fallLabel,
  choices,
  designName,
  rotate,
  upcoming,
} from "./designs";
import {
  daysIn,
  monthNames,
  shortMonths,
  validDate,
} from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { Senders } from "./senders";
import { sendersReady } from "./signers";
import { Motif } from "./symbols";
import type { Person } from "./types";
import { ZoneField } from "./zone-field";

/** Adding or editing a person: date, time zone, card design and greeting. */
@Component({
  selector: "pc-editor",
  imports: [FormsModule, Greeting, Library, Motif, Senders, ZoneField],
  templateUrl: "editor.html",
})
export class Editor {
  app = inject(APP);
  @Input({ required: true }) p!: Person;
  earlyDays = [3, 7, 14]; // as in api/cards/early.py
  sendersReady = sendersReady;
  fallLabel = fallLabel;
  choices = choices;
  designName = designName;
  rotate = rotate;
  upcoming = upcoming;
  daysIn = daysIn;
  monthNames = monthNames;
  shortMonths = shortMonths;
  validDate = validDate;

  // Day and month picker; typing in the fields still works.
  datePicker = false;
  pickMonth(p: Person, month: number) {
    p.month = month;
    p.day = Math.min(p.day || 1, daysIn(month).length);
  }
  pickDay(p: Person, day: number) {
    p.day = day;
    this.datePicker = false;
  }

  // A template replaces both text fields; the last draft can come back.
  previous: { headline: string; message: string } | null = null;
  applyWish(text: { headline: string; message: string }) {
    this.previous = { headline: this.p.headline ?? "", message: this.p.message };
    Object.assign(this.p, text);
  }
  undoWish(p: Person) {
    if (this.previous) Object.assign(p, this.previous);
    this.previous = null;
  }
}
