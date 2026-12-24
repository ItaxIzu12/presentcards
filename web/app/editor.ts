import { AfterViewInit, Component, ElementRef, HostListener, Input, OnInit, inject, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { choices, designName, rotate, upcoming } from "./designs";
import { daysIn, keepDay, monthNames, validDate } from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { Scene } from "./scene";
import { Senders } from "./senders";
import { sendersReady } from "./signers";
import type { Person } from "./types";
import { ZoneField } from "./zone-field";

/** Name, birthday and time zone first; card, words and early reminder on demand. */
@Component({
  selector: "pc-editor",
  imports: [FormsModule, Greeting, Library, Scene, Senders, ZoneField],
  templateUrl: "editor.html",
})
export class Editor implements OnInit, AfterViewInit {
  app = inject(APP);
  @Input({ required: true }) p!: Person;
  earlyDays = [3, 7, 14]; // as in api/cards/early.py
  choices = choices;
  designName = designName;
  rotate = rotate;
  upcoming = upcoming;
  daysIn = daysIn;
  keepDay = keepDay;
  monthNames = monthNames;

  /** Someone who comes back wants to write; someone new only has to save. */
  writing = false;
  /** The designs are large drawings, so they wait until someone wants to choose. */
  choosing = false;
  private opened = "";
  private title = viewChild<ElementRef<HTMLElement>>("title");
  ngOnInit() {
    this.writing = !!this.p.id;
    this.opened = JSON.stringify(this.p);
  }
  ngAfterViewInit() {
    this.title()?.nativeElement.focus({ preventScroll: true });
  }

  // Leaving
  private changed() {
    return JSON.stringify(this.p) !== this.opened;
  }
  close() {
    if (!this.changed() || confirm("Änderungen verwerfen?")) this.app.back();
  }
  @HostListener("window:beforeunload", ["$event"])
  keep(event: Event) {
    if (this.changed()) event.preventDefault();
  }
  save() {
    if (!this.missing()) this.app.saveGreeting(this.p);
  }
  /** What still keeps the person from being saved, in words. */
  missing() {
    const { name, zone, senders } = this.p;
    const gaps = [
      !name.trim() && "Name",
      !validDate(this.p) && "Geburtstag",
      !zone.trim() && "Zeitzone",
      !sendersReady(senders) && "Name zur Unterschrift",
    ].filter((gap) => !!gap);
    return gaps.length ? "Es fehlt noch: " + gaps.join(", ") + "." : "";
  }
  leapDay() {
    return this.p.day === 29 && this.p.month === 2;
  }

  // What a closed section holds
  textSummary() {
    const { headline, message, senders } = this.p;
    const text = message.trim() || headline?.trim() || "";
    const names = (senders ?? []).map((s) => s.name.trim()).filter(Boolean).join(", ");
    return (
      (text ? "„" + (text.length > 60 ? text.slice(0, 60).trimEnd() + " …" : text) + "“" : "Standardgruß") +
      (names ? ", von " + names : ", ohne Unterschrift")
    );
  }
  designSummary() {
    return designName(this.p.theme) + (this.p.rotation === "fixed" ? ", jedes Jahr" : ", danach jedes Jahr ein anderes");
  }
  reminderSummary() {
    return this.p.early ? this.p.early + " Tage vorher und am Geburtstag" : "Am Geburtstag";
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
