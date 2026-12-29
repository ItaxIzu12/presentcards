import { Component, inject } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { designName } from "./designs";
import { calendarCells, inline, sealOf, monthNames, weekdays, type Dated } from "./dates";
import { NextReminderLine } from "./next-reminder";
import { isHoliday, kindOf, occasionDesign } from "./occasion-cards";
import { draftOf } from "./occasion-editor";
import { addressed, cardOf, eventHeadline, events, holidayOf, occasionTitle, written, type Addressed, type Event } from "./occasion-names";
import { groupsOf, relationTitle } from "./relations";
import type { Occasion, Person } from "./types";

/** One row or calendar mark: a birthday, or an occasion if one is given. */
type Entry = Required<Pick<Person, "start" | "expires" | "zone" | "day" | "month">> & {
  key: string;
  year: number;
  name: string;
  person?: Person; // always for a birthday
  card?: Addressed; // only for an occasion
  on?: string; // the day itself, where a card opens on its eve
  event?: Event; // several cards for the same day and occasion, as one row
};
/** More cards than this for one occasion are a list, and the rest is in their own area. */
const CARDS = 4;

/**
 * Overview and calendar tabs. The overview starts with what is on today, or
 * else next, and goes on in order of time. Birthdays and occasions share one
 * list. An occasion with many cards is one row there, never one for each card.
 */
@Component({
  selector: "pc-overview",
  imports: [FormsModule, NextReminderLine, NgTemplateOutlet],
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
  /** Birthdays and occasions ahead by time, a birthday before an occasion on the same day. */
  moments() {
    const state = this.app.state();
    return [
      ...(state?.people ?? []).map((p) => this.birthdayEntry(p)),
      ...events(state)
        .filter((e) => !e.cards[0]!.occasion.past)
        .map((e): Entry => {
          const first = this.occasionEntry(e.cards[0]!);
          return e.cards.length === 1 ? first : { ...first, key: "e" + e.cards[0]!.occasion.id, name: e.title, event: e };
        }),
    ].sort((a, b) => Date.parse(a.start) - Date.parse(b.start) || Number(!!a.card) - Number(!!b.card));
  }
  /** What the page starts with: everything whose card is open now, otherwise the next day with something on it. */
  focus() {
    const app = this.app;
    if (app.tab || this.filtered()) return [];
    const all = this.moments();
    const open = all.filter((e) => app.active(e));
    if (open.length) return open;
    const next = all.find((e) => app.now() < Date.parse(e.expires)) ?? all[0];
    return all.filter((e) => e.day === next!.day && e.month === next!.month && e.year === next!.year);
  }
  /** The headline and its cards: the birthdays, or the first occasion if it is nobody's. */
  lead() {
    const focus = this.focus();
    const birthdays = focus.filter((e) => e.person);
    if (birthdays.length)
      return { title: this.birthdayHeadline(birthdays), cards: birthdays, more: 0, event: undefined };
    const first = focus[0];
    return first && { ...this.block(first), title: eventHeadline(this.eventOf(first), this.app.when(first)) };
  }
  /** Occasions of the same day below it. */
  also() {
    const focus = this.focus();
    return focus.filter((e) => e.card).slice(focus.some((e) => e.person) ? 0 : 1).map((e) => this.block(e));
  }
  private block(e: Entry) {
    const event = this.eventOf(e);
    const many = event.cards.length > CARDS;
    return {
      title: event.title,
      event,
      cards: event.cards.slice(0, CARDS).map((c) => this.occasionEntry(c)),
      more: many ? event.cards.length : 0,
    };
  }
  private eventOf(e: Entry): Event {
    return e.event ?? { key: e.key, title: occasionTitle(e.card!.occasion), kind: e.card!.occasion.kind, cards: [e.card!] };
  }
  private birthdayHeadline(people: Entry[]) {
    const names =
      people.length > 3
        ? people.length + " Personen"
        : new Intl.ListFormat("de-DE").format(people.map((p) => p.name));
    const when = this.app.when(people[0]!);
    const one = people.length === 1;
    if (when === "Vorbei") return names + (one ? " hatte" : " hatten") + " Geburtstag";
    return when + (one ? " hat " : " haben ") + names + " Geburtstag";
  }
  inline = inline;
  names(e: Event) {
    const names = e.cards.map((c) => c.name);
    return names.length > 3
      ? names.length + " Karten"
      : new Intl.ListFormat("de-DE").format(names);
  }
  /** Whether the card says something of its own, or for several cards how many do. */
  prepared(e: Entry) {
    if (!e.event) return this.hasText(e) ? "Text steht" : "";
    const n = e.event.cards.filter((c) => written(c.occasion)).length;
    return n === e.event.cards.length ? "Alle Texte stehen" : n ? n + " von " + e.event.cards.length + " Texten " + (n === 1 ? "steht" : "stehen") : "";
  }
  hasText(e: Entry) {
    return e.card ? written(e.card.occasion) : !!(e.person!.headline?.trim() || e.person!.message.trim());
  }
  theme(e: Entry) {
    return e.card ? e.card.occasion.theme + " trim-" + occasionDesign(e.card.occasion.theme).trim : e.person!.theme;
  }
  initial(e: Entry) {
    return sealOf(e.card ? cardOf(e.card).name : e.name);
  }
  share(e: Entry) {
    return e.card ? this.app.share(e.card.occasion, false) : this.app.share(e.person!);
  }
  preview(e: Entry) {
    if (e.card) this.app.showOccasion(e.card.occasion.id);
    else this.app.preview(e.person!);
  }
  openEvent(e: Event) {
    // Leads to the holiday itself, not just to the page.
    this.app.switchTab(5);
    if (isHoliday(e.kind)) this.app.holidayWanted.set(holidayOf(e));
  }
  edit(e: Entry) {
    if (!e.card) return this.app.change(e.person!);
    this.app.occasionDraft.set(draftOf(e.card));
    window.scrollTo(0, 0);
  }
  /** What the list below shows: everything that is not already above it. */
  rows() {
    const above = new Set(this.focus().map((e) => e.key));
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
    // A card that opens on the eve still belongs to the day itself.
    return new Date(p.on ? p.on + "T12:00:00Z" : p.start!).toLocaleDateString("de-DE", {
      timeZone: p.on ? "UTC" : p.zone,
      ...options,
    });
  }
  fullDate(p: Dated) {
    return this.date(p, { weekday: "long", day: "numeric", month: "long" });
  }
  weekdayOf(p: Dated) {
    return this.date(p, { weekday: "short" });
  }
  dayOf(p: Entry) {
    return this.app.tab ? p.day : parseInt(this.date(p, { day: "numeric" }));
  }
  /** End of the card link in the sender's own time. */
  openUntil(p: Dated) {
    return (
      new Date(p.expires!).toLocaleString("de-DE", {
        weekday: "long",
        hour: "2-digit",
        minute: "2-digit",
      }) + "\u00a0Uhr"
    );
  }
  private birthdayEntry(p: Person): Entry {
    return {
      key: "p" + p.id,
      name: p.name,
      person: p,
      zone: p.zone,
      day: p.day,
      month: p.month,
      year: p.occurrenceYear!,
      start: p.start!,
      expires: p.expires!,
    };
  }
  private occasionEntry(c: Addressed): Entry {
    const { id, day, month, year, start, expires, on } = c.occasion;
    return { key: "o" + id, name: c.name, card: c, zone: c.zone, day, month, year, start, expires, on };
  }
  private entries() {
    const state = this.app.state();
    const group = this.group();
    const all = [
      ...(state?.people ?? []).map((p) => this.birthdayEntry(p)),
      ...addressed(state).filter((c) => this.listed(c.occasion)).map((c) => this.occasionEntry(c)),
    ];
    return group ? all.filter((e) => relationTitle(e.person ?? e.card?.person ?? {}) === group) : all;
  }
  private listed(o: Occasion) {
    const { tab, query, calYear } = this.app;
    if (o.past) return false;
    // A date that holds for one year only belongs in that year's calendar.
    return !tab || !!query || o.year === calYear || !(o.once || o.rule || (o.every ?? 1) > 1 || kindOf(o.kind).dates === "movable");
  }
  /** Birthdays and occasions, filtered and sorted for the current view. */
  list() {
    const app = this.app;
    if (!app.tab && !this.filtered()) return this.moments();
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
