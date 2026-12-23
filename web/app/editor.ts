import { Component, Input, ViewChild, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import {
  celebrationLabel,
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
  zoneCity,
  zoneRegion,
} from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { Occasions } from "./occasions";
import { Motif } from "./symbols";
import type { Person } from "./types";

/** Adding or editing a person: date, time zone, card design and greeting. */
@Component({
  selector: "pc-editor",
  imports: [FormsModule, Greeting, Library, Motif, Occasions],
  templateUrl: "editor.html",
})
export class Editor {
  app = inject(APP);
  @Input({ required: true }) p!: Person;
  @ViewChild(Occasions) occasions?: Occasions;
  earlyDays = [3, 7, 14]; // as in api/cards/early.py
  save(p: Person) {
    // Saving closes the editor and would drop a half-entered occasion.
    if (this.occasions?.draft())
      return this.app.error.set("Speichere den offenen Anlass oder brich ihn ab.");
    void this.app.saveGreeting(p);
  }
  celebrationLabel = celebrationLabel;
  choices = choices;
  designName = designName;
  rotate = rotate;
  upcoming = upcoming;
  daysIn = daysIn;
  monthNames = monthNames;
  shortMonths = shortMonths;
  validDate = validDate;
  zoneCity = zoneCity;
  zoneRegion = zoneRegion;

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

  // Time zone combobox: type to filter, or open the full list with the arrow.
  zoneOpen = false;
  zoneQuery: string | null = null;
  zoneActive = 0;
  zoneMatches() {
    const q = (this.zoneQuery ?? "").trim().toLowerCase().replaceAll(" ", "_");
    const zones = this.app.zones;
    return q ? zones.filter((z) => z.toLowerCase().includes(q)) : zones;
  }
  showActiveZone() {
    setTimeout(() =>
      document
        .getElementById("zone-opt-" + this.zoneActive)
        ?.scrollIntoView({ block: "nearest" }),
    );
  }
  toggleZones(p: Person) {
    if (this.zoneOpen) {
      this.zoneOpen = false;
      return;
    }
    this.zoneQuery = null;
    this.zoneActive = Math.max(0, this.app.zones.indexOf(p.zone));
    this.zoneOpen = true;
    document.getElementById("zone-input")?.focus();
    setTimeout(() =>
      document
        .getElementById("zone-opt-" + this.zoneActive)
        ?.scrollIntoView({ block: "center" }),
    );
  }
  pickZone(p: Person, zone: string) {
    p.zone = zone;
    this.zoneQuery = null;
    this.zoneOpen = false;
  }
  zoneKey(event: KeyboardEvent, p: Person) {
    const list = this.zoneMatches();
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!this.zoneOpen) return this.toggleZones(p);
      const step = event.key === "ArrowDown" ? 1 : -1;
      this.zoneActive = Math.min(
        list.length - 1,
        Math.max(0, this.zoneActive + step),
      );
      this.showActiveZone();
    } else if (
      event.key === "Enter" &&
      this.zoneOpen &&
      list[this.zoneActive]
    ) {
      event.preventDefault();
      this.pickZone(p, list[this.zoneActive]);
    } else if (event.key === "Escape" && this.zoneOpen) {
      event.preventDefault();
      this.zoneOpen = false;
    }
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
