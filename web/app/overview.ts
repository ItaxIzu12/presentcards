import { Component, inject } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { designName } from "./designs";
import { calendarCells, initials, monthNames, weekdays, type Dated } from "./dates";
import { occasionTitle } from "./occasion-names";
import type { Occasion, Person } from "./types";

/** One row or calendar mark: a birthday, or an occasion if one is given. */
type Entry = Required<Pick<Person, "start" | "expires" | "zone" | "day" | "month">> & {
  key: string;
  year: number;
  person: Person;
  occasion?: Occasion;
};

/** Overview and calendar tabs: birthdays and occasions, and the month grid above it. */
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
  occasionTitle = occasionTitle;

  /** Everyone whose card is open now, otherwise everyone on the next date. */
  heroes() {
    const app = this.app;
    if (app.tab || app.query) return [];
    const people = app
      .state()!
      .people.slice()
      .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!));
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
  /** The envelope belongs to birthdays, so today's occasions get their own list. */
  todayOccasions() {
    const app = this.app;
    if (app.tab || app.query) return [];
    return this.list().filter((e) => e.occasion && app.active(e));
  }
  /** What the list below shows: everything that is not already above it. */
  rows() {
    const above = new Set([
      ...this.heroes().map((p) => "p" + p.id),
      ...this.todayOccasions().map((e) => e.key),
    ]);
    return this.list().filter((e) => !above.has(e.key));
  }
  /** The rows grouped by month. */
  months() {
    const app = this.app;
    const year = new Date(app.now()).getFullYear();
    const groups: { key: string; title: string; entries: Entry[] }[] = [];
    for (const e of this.rows().slice(0, app.shown)) {
      const key = e.year + "-" + e.month;
      if (groups.at(-1)?.key !== key)
        groups.push({
          key,
          title:
            monthNames[e.month - 1] + (e.year === year ? "" : " " + e.year),
          entries: [],
        });
      groups.at(-1)!.entries.push(e);
    }
    return groups;
  }
  // Dates come from the API's start time, so 29 February shows the day the
  // card really opens.
  private date(p: Dated, options: Intl.DateTimeFormatOptions) {
    return new Date(p.start!).toLocaleDateString("de-DE", {
      timeZone: p.zone,
      ...options,
    });
  }
  fullDate(p: Person) {
    return this.date(p, { weekday: "long", day: "numeric", month: "long" });
  }
  weekdayOf(p: Dated) {
    return this.date(p, { weekday: "short" });
  }
  dayOf(p: Entry) {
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
  private entries() {
    return (this.app.state()?.people ?? []).flatMap((p): Entry[] => [
      {
        key: "p" + p.id,
        person: p,
        zone: p.zone,
        day: p.day,
        month: p.month,
        year: p.occurrenceYear!,
        start: p.start!,
        expires: p.expires!,
      },
      ...(p.occasions ?? []).map((o) => ({
        key: "o" + o.id,
        person: p,
        occasion: o,
        zone: p.zone,
        day: o.day,
        month: o.month,
        year: o.year,
        start: o.start,
        expires: o.expires,
      })),
    ]);
  }
  /** Birthdays and occasions, filtered and sorted for the current view. */
  list() {
    const app = this.app;
    const query = app.query.toLocaleLowerCase().trim();
    const found = this.entries().filter((e) =>
      (e.person.name + (e.occasion ? " " + occasionTitle(e.occasion) : ""))
        .toLocaleLowerCase()
        .includes(query),
    );
    return app.tab
      ? found
          .filter((e) => query || e.month === app.calMonth + 1)
          .sort((a, b) => a.month - b.month || a.day - b.day)
      : found.sort((a, b) => Date.parse(a.start) - Date.parse(b.start));
  }

  /** "3 Geburtstage, 1 Anlass" */
  countLabel(rows: Entry[]) {
    const occasions = rows.filter((e) => e.occasion).length;
    const birthdays = rows.length - occasions;
    return [
      birthdays && birthdays + (birthdays === 1 ? " Geburtstag" : " Geburtstage"),
      occasions && occasions + (occasions === 1 ? " Anlass" : " Anlässe"),
    ]
      .filter(Boolean)
      .join(", ");
  }

  // Calendar month view.
  calendarTitle() {
    return monthNames[this.app.calMonth] + " " + this.app.calYear;
  }
  calendarCells() {
    const app = this.app;
    return calendarCells(app.calYear, app.calMonth, app.now(), this.entries());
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

  // Lists show 8 entries at a time; "Weitere anzeigen" adds the next 8.
  showMore(rows: Entry[]) {
    const app = this.app;
    const first = rows[app.shown];
    app.shown += app.pageSize;
    // Keyboard and screen reader users continue at the first new row.
    if (first)
      setTimeout(() =>
        document
          .querySelector<HTMLElement>("#" + first.key + " button")
          ?.focus(),
      );
  }
  jumpTo(e: Entry) {
    const app = this.app;
    const index = this.list().findIndex((other) => other.key === e.key);
    if (index >= app.shown)
      app.shown = Math.ceil((index + 1) / app.pageSize) * app.pageSize;
    setTimeout(() =>
      document
        .getElementById(e.key)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }
}
