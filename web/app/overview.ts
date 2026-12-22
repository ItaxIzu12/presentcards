import { Component, inject } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { designName } from "./designs";
import { calendarCells, initials, monthNames, weekdays } from "./dates";
import type { Person } from "./types";

/** Overview and calendar tabs: the people list, and the month grid above it. */
@Component({
  selector: "pc-overview",
  imports: [FormsModule, NgTemplateOutlet],
  templateUrl: "overview.html",
})
export class Overview {
  app = inject(APP);
  designName = designName;
  monthNames = monthNames;
  weekdays = weekdays;

  /** Everyone whose card is open now, otherwise everyone on the next date. */
  heroes() {
    const app = this.app;
    if (app.tab || app.query) return [];
    const people = this.list();
    const open = people.filter((p) => app.active(p));
    if (open.length) return open;
    const next = people[0];
    return people.filter((p) => p.day === next.day && p.month === next.month);
  }
  headline() {
    const people = this.heroes();
    const names =
      people.length > 3
        ? people.length + " Personen"
        : new Intl.ListFormat("de-DE").format(people.map((p) => p.name));
    return (
      this.app.when(people[0]) +
      (people.length === 1 ? " hat " : " haben ") +
      names +
      " Geburtstag"
    );
  }
  /** The people after the heroes, grouped by the month of their next birthday. */
  months() {
    const app = this.app;
    const year = new Date(app.now()).getFullYear();
    const groups: { key: string; title: string; people: Person[] }[] = [];
    for (const p of this.list().slice(this.heroes().length, app.shown)) {
      const key = p.occurrenceYear + "-" + p.month;
      if (groups.at(-1)?.key !== key)
        groups.push({
          key,
          title:
            monthNames[p.month - 1] +
            (p.occurrenceYear === year ? "" : " " + p.occurrenceYear),
          people: [],
        });
      groups.at(-1)!.people.push(p);
    }
    return groups;
  }
  // Dates come from the API's start time, so 29 February shows the day the
  // card really opens.
  private date(p: Person, options: Intl.DateTimeFormatOptions) {
    return new Date(p.start!).toLocaleDateString("de-DE", {
      timeZone: p.zone,
      ...options,
    });
  }
  fullDate(p: Person) {
    return this.date(p, { weekday: "long", day: "numeric", month: "long" });
  }
  weekdayOf(p: Person) {
    return this.date(p, { weekday: "short" });
  }
  dayOf(p: Person) {
    return this.app.tab ? p.day : parseInt(this.date(p, { day: "numeric" }));
  }
  /** End of the card link in the sender's own time. */
  openUntil(p: Person) {
    return (
      new Date(p.expires!).toLocaleString("de-DE", {
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
      }) + "\u00a0Uhr"
    );
  }
  hasGreeting(p: Person) {
    return !!(p.headline?.trim() || p.message.trim());
  }
  initial(p: Person) {
    return Array.from(initials(p.name))[0] ?? "";
  }
  list() {
    const app = this.app;
    const query = app.query.toLocaleLowerCase().trim();
    const people = app
      .state()!
      .people.filter((p) => p.name.toLocaleLowerCase().includes(query));
    return app.tab
      ? people
          .filter((p) => query || p.month === app.calMonth + 1)
          .sort((a, b) => a.month - b.month || a.day - b.day)
      : people.sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!));
  }

  // Calendar month view.
  calendarTitle() {
    return monthNames[this.app.calMonth] + " " + this.app.calYear;
  }
  calendarCells() {
    const app = this.app;
    return calendarCells(
      app.calYear,
      app.calMonth,
      app.now(),
      app.state()?.people ?? [],
    );
  }
  shiftMonth(step: number) {
    const app = this.app;
    app.resetShown();
    const d = new Date(app.calYear, app.calMonth + step, 1);
    app.calYear = d.getFullYear();
    app.calMonth = d.getMonth();
  }
  thisMonth() {
    const app = this.app;
    app.resetShown();
    const d = new Date(app.now());
    app.calYear = d.getFullYear();
    app.calMonth = d.getMonth();
  }
  isThisMonth() {
    const d = new Date(this.app.now());
    return (
      d.getFullYear() === this.app.calYear && d.getMonth() === this.app.calMonth
    );
  }
  dayLabel(day: number, people: Person[]) {
    return (
      day +
      ". " +
      monthNames[this.app.calMonth] +
      ": " +
      people.map((p) => p.name).join(", ")
    );
  }

  // Lists show 8 people at a time; "Weitere anzeigen" adds the next 8.
  showMore(rows: Person[]) {
    const app = this.app;
    const first = rows[app.shown];
    app.shown += app.pageSize;
    // Keyboard and screen reader users continue at the first new row.
    if (first)
      setTimeout(() =>
        document
          .querySelector<HTMLElement>("#p" + first.id + " button")
          ?.focus(),
      );
  }
  jumpTo(p: Person) {
    const app = this.app;
    const index = this.list().findIndex((q) => q.id === p.id);
    if (index >= app.shown)
      app.shown = Math.ceil((index + 1) / app.pageSize) * app.pageSize;
    setTimeout(() =>
      document
        .getElementById("p" + p.id)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }
}
