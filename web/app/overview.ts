import { Component, inject } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { designName } from "./designs";
import { calendarCells, inline, sealOf, monthNames, weekdays, type Dated } from "./dates";
import { kindOf } from "./occasion-cards";
import { draftOf } from "./occasion-editor";
import { addressed, events, occasionTitle, type Addressed, type Event } from "./occasion-names";
import { groupsOf, relationTitle } from "./relations";
import type { Occasion, Person } from "./types";

/** One row or calendar mark: a birthday, or an occasion if one is given. */
type Entry = Required<Pick<Person, "start" | "expires" | "zone" | "day" | "month">> & {
  key: string;
  year: number;
  name: string;
  person?: Person; // always for a birthday
  card?: Addressed; // only for an occasion
};

/**
 * Overview and calendar tabs. The overview lists birthdays and only points to
 * the next occasions; calendar and search show both.
 */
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

  relationTitle = relationTitle;
  groups() {
    return groupsOf(this.app.state()?.people ?? []);
  }
  /** The chosen group, as long as someone is in it. */
  group() {
    return this.groups().includes(this.app.group) ? this.app.group : "";
  }
  /** Whether the overview is a plain list of what was asked for. */
  filtered() {
    return !!this.app.query || (!this.app.tab && !!this.group());
  }
  /** Everyone whose card is open now, otherwise everyone on the next date. */
  heroes() {
    const app = this.app;
    if (app.tab || this.filtered()) return [];
    const people = app
      .state()!
      .people.slice()
      .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!));
    const open = people.filter((p) => app.active(p));
    if (open.length) return open;
    const next = people.find((p) => app.now() < Date.parse(p.expires!)) ?? people[0];
    return people.filter((p) => p.day === next.day && p.month === next.month);
  }
  headline() {
    const people = this.heroes();
    const names =
      people.length > 3
        ? people.length + " Personen"
        : new Intl.ListFormat("de-DE").format(people.map((p) => p.name));
    const when = this.app.when(people[0]);
    if (when === "Vorbei") return names + (people.length === 1 ? " hatte" : " hatten") + " Geburtstag";
    return (
      when +
      (people.length === 1 ? " hat " : " haben ") +
      names +
      " Geburtstag"
    );
  }
  /** The next occasions for the block that leads to their own area. */
  nextOccasions() {
    const app = this.app;
    if (app.tab || this.filtered()) return [];
    return events(app.state()).filter((e) => !e.cards[0].occasion.past);
  }
  names(e: Event) {
    const names = e.cards.map((c) => c.name);
    return names.length > 3
      ? names.length + " Karten"
      : new Intl.ListFormat("de-DE").format(names);
  }
  whenOf(e: Event) {
    const { zone, occasion } = e.cards[0];
    return inline(this.app.when({ ...occasion, zone }));
  }
  openOccasion(e: Event) {
    if (e.cards.length === 1) this.app.showOccasion(e.cards[0].occasion.id);
    else this.app.switchTab(5);
  }
  edit(e: Entry) {
    if (!e.card) return this.app.change(e.person!);
    this.app.occasionDraft.set(draftOf(e.card));
    window.scrollTo(0, 0);
  }
  /** What the list below shows: everything that is not already above it. */
  rows() {
    const above = new Set(this.heroes().map((p) => "p" + p.id));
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
    return sealOf(p.name);
  }
  private entries() {
    const state = this.app.state();
    const group = this.group();
    const all = [
      ...(state?.people ?? []).map((p): Entry => ({
        key: "p" + p.id,
        name: p.name,
        person: p,
        zone: p.zone,
        day: p.day,
        month: p.month,
        year: p.occurrenceYear!,
        start: p.start!,
        expires: p.expires!,
      })),
      ...addressed(state).filter((c) => this.listed(c.occasion)).map((c): Entry => ({
        key: "o" + c.occasion.id,
        name: c.name,
        card: c,
        zone: c.zone,
        day: c.occasion.day,
        month: c.occasion.month,
        year: c.occasion.year,
        start: c.occasion.start,
        expires: c.occasion.expires,
      })),
    ];
    return group ? all.filter((e) => relationTitle(e.person ?? e.card?.person ?? {}) === group) : all;
  }
  private listed(o: Occasion) {
    const { tab, query, calYear } = this.app;
    if (o.past || (!tab && !this.filtered())) return false;
    // A date that holds for one year only belongs in that year's calendar.
    return !tab || !!query || o.year === calYear || !(o.once || kindOf(o.kind).dates === "movable");
  }
  /** Birthdays and occasions, filtered and sorted for the current view. */
  list() {
    const app = this.app;
    const query = app.query.toLocaleLowerCase().trim();
    const found = this.entries().filter((e) =>
      [e.name, e.card && occasionTitle(e.card.occasion), relationTitle(e.person ?? e.card?.person ?? {})]
        .filter(Boolean)
        .join(" ")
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
    const occasions = rows.filter((e) => e.card).length;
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
