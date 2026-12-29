import { AfterViewInit, Component, ElementRef, Input, OnDestroy, OnInit, inject, signal, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { daysIn, monthNames, zoneCity } from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { OccasionDates } from "./occasion-dates";
import { Senders } from "./senders";
import { copySenders, finished, sendersReady } from "./signers";
import { addressesOf, addressOf, kindLanguages, languageHint, languageName, unchecked, writersOf, type Address } from "./language-names";
import { langTag } from "./languages";
import { categories, kindOf, kinds, occasionDesigns, wordingOf, type Language, type OccasionKind } from "./occasion-cards";
import { namesSeveral, occasionTitle, openingText, severalSign, type Addressed } from "./occasion-names";
import { easterDays, numbers, pauses, weekdaysOf, type Pattern } from "./repeats";
import { fitting, startOf } from "./fitting";
import { ReminderChoice, choiceText } from "./reminder-choice";
import { savedAs, type RelationKind } from "./relations";
import { Scene } from "./scene";
import type { Card, Occasion } from "./types";
import { ZoneField } from "./zone-field";
import { everySet, textsFor } from "../occasion-library";

type Text = { headline: string; message: string; closing: string };
export type OccasionDraft = Pick<
  Occasion,
  "kind" | "label" | "day" | "month" | "region" | "recipient" | "theme" | "language" | "plural" | "formal" | "we" | "headline" | "message" | "closing" | "senders" | "early" | "remind"
> & {
  id?: number;
  person: number | null; // null: a recipient of its own, with this name and time zone
  zone: string;
  year: number | null; // only for something that happens once
  rule: string; // in place of the day, see repeats.ts
  every: number; // years from one to the next, and the first of them
  since: number | null;
  occurrence?: number; // the card this was opened for
};

const pair = (t: { headline: string; message: string }) => t.headline.trim() + "\n" + t.message.trim();
const everyText = [...everySet.values()];
type Place = { topic: string; tone: string; variant: number };
/** Every template there is and where it stands, to tell them from words someone wrote. */
const templates = new Map<string, Place>(
  everyText.flatMap((set) =>
    set.topics.flatMap((t) =>
      t.groups.flatMap((g) => g.texts.map((x, variant) => [pair(x), { topic: t.name, tone: g.tone, variant }] as const)),
    ),
  ),
);
const closings = new Set(everyText.flatMap((set) => set.closings));

/** A new occasion with a matching design and text already in place. */
export function newOccasion(kind: OccasionKind, person: number | null, zone: string): OccasionDraft {
  const d: OccasionDraft = {
    // No date preset: one that nobody chose must not be saved.
    person, zone, kind, label: "", day: 0, month: 0,
    year: kindOf(kind).dates === "once" ? new Date().getFullYear() : null,
    rule: "", every: 1, since: null,
    region: kind === "fathersday" ? "de" : "", recipient: "", language: "de",
    plural: false, formal: false, we: false,
    theme: kindOf(kind).designs[0], headline: "", message: "", closing: "", senders: [], early: 0, remind: "usual",
  };
  return Object.assign(d, suggestion(d));
}
export function draftOf({ person, zone, occasion: o }: Addressed): OccasionDraft {
  return {
    id: o.id, person: person?.id ?? null, zone, kind: o.kind, label: o.label, day: o.day, month: o.month,
    year: o.once ? o.year : null, rule: o.rule ?? "", every: o.every ?? 1,
    // The next one is as good as the first to count from.
    since: (o.every ?? 1) > 1 ? o.year : null, region: o.region, recipient: o.recipient, theme: o.theme,
    language: o.language, plural: o.plural, formal: o.formal, we: o.we, headline: o.headline, message: o.message, closing: o.closing,
    senders: copySenders(o.senders), early: o.early, remind: o.remind,
    // After an event that is over, a new date makes it a new card.
    ...(o.past ? {} : { occurrence: o.year }),
  };
}
/** A template in place of the current one, on the same subject where there is one. */
function suggestion(d: OccasionDraft, relation: RelationKind | "" = "", place: Place | null = templates.get(pair(d)) ?? null): Text {
  const set = textsFor(d.kind, d.language, d);
  const topics = fitting(set.topics, relation);
  const { groups } = topics.find((t) => t.name === place?.topic) ?? topics[0];
  const { texts } = groups.find((g) => g.tone === place?.tone) ?? groups[startOf(groups, relation)];
  return { ...(texts[place?.variant ?? 0] ?? texts[0]), closing: set.closings[0] };
}

/** Adding or editing an occasion: who, what, when, and the card for it. */
@Component({
  selector: "pc-occasion-editor",
  imports: [FormsModule, NgTemplateOutlet, Greeting, Library, OccasionDates, ReminderChoice, Scene, Senders, ZoneField],
  templateUrl: "occasion-editor.html",
})
export class OccasionEditor implements OnInit, AfterViewInit, OnDestroy {
  app = inject(APP);
  @Input({ required: true }) d!: OccasionDraft;
  categories = categories;
  monthNames = monthNames;
  openingText = openingText;
  zoneCity = zoneCity;
  busy = signal(false);
  years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() + i);
  private opened = "";
  private openedZone = "";
  /** Someone chose the form of address, or who writes. From then on no name decides that any more. */
  private chosen = { address: false, sender: false, language: false };
  /** The kind this occasion had when it was opened. */
  saved: OccasionKind | null = null;

  ngOnInit() {
    // Without a name of its own the card shows the person's, so the field does too.
    this.d.recipient ||= this.person()?.name ?? "";
    // A saved card stays as it is.
    if (this.d.id)
      this.chosen = {
        address: this.d.formal || this.d.plural !== namesSeveral(this.d.recipient),
        sender: this.d.we !== severalSign(this.d.senders),
        language: true,
      };
    else {
      this.automatic = pair(this.d);
      this.suggestVoice();
    }
    this.opened = JSON.stringify(this.d);
    this.openedZone = this.d.zone;
    this.app.unsaved = () => JSON.stringify(this.d) !== this.opened;
    this.saved = this.d.id ? this.d.kind : null;
  }
  ngOnDestroy() {
    this.app.unsaved = () => false;
  }
  private title = viewChild<ElementRef<HTMLElement>>("title");
  ngAfterViewInit() {
    this.title()?.nativeElement.focus({ preventScroll: true });
  }
  people() {
    return this.app.state()?.people ?? [];
  }
  person() {
    return this.people().find((p) => p.id === this.d.person);
  }
  relation() {
    return this.person()?.relation ?? "";
  }
  /** The text Sealday put on a new card by itself. Nobody has chosen it yet. */
  private automatic: string | null = null;
  /** The name follows the person. Changing it afterwards only concerns this card. */
  pickPerson(id: number) {
    this.d.person = id;
    this.d.recipient = this.person()?.name ?? "";
    this.suggestVoice(true);
  }
  // Either a saved person or a recipient of its own, never both. What was
  // entered for the other choice waits here until the form closes.
  private aside: Pick<OccasionDraft, "person" | "recipient"> | null = null;
  pickSource(own: boolean) {
    const d = this.d;
    if (own === (d.person === null)) return;
    const { person, recipient } = d;
    const before = this.aside;
    this.aside = { person, recipient };
    if (before) Object.assign(d, before);
    else if (!own) this.pickPerson(this.people()[0].id!);
    else {
      // A name already made up for this card fits, the person's does not.
      if (recipient.trim() === this.person()?.name) d.recipient = "";
      d.person = null;
    }
    this.suggestVoice(true);
  }
  kindsIn(category: string) {
    // What is switched off stays for the occasion that already has it.
    const off = this.app.state()?.hiddenHolidays ?? [];
    return kinds.filter(
      (k) => k.category === category && ((!k.retired && !off.includes(k.id)) || k.id === this.saved || k.id === this.d.kind),
    );
  }
  kind() {
    return kindOf(this.d.kind);
  }
  designs() {
    return occasionDesigns.filter((x) => this.kind().designs.includes(x.id));
  }
  texts() {
    return textsFor(this.d.kind, this.d.language, this.d);
  }
  wording() {
    return wordingOf(this.d.kind, this.d.language, this.d);
  }
  addresses() {
    return addressesOf(this.d.kind, this.d.language);
  }
  address(): Address {
    return addressOf(this.d.kind, this.d.language, this.d);
  }
  writers() {
    return writersOf(this.d.language);
  }
  languages() {
    return kindLanguages(this.kind());
  }
  languageName = languageName;
  languageHint = languageHint;
  langTag = langTag;
  /** Texts nobody who grew up with the language has read yet. */
  unchecked() {
    return unchecked.includes(this.d.language);
  }
  /** The person's own language, where this occasion has no texts in it. */
  notWritten() {
    const language = this.person()?.language ?? "de";
    return !this.d.id && !this.languages().includes(language) ? languageName(language) : "";
  }
  /**
   * Suggests "du" or "ihr" from the name on the card, "ich" or "wir" from the
   * signatures. Only templates follow, without a question while someone types.
   * For another person a new card also gets a text that fits the relation.
   */
  suggestVoice(another = false) {
    const d = this.d;
    const before = this.texts();
    this.adopt();
    if (!this.chosen.address) {
      const person = this.person();
      d.plural = namesSeveral(d.recipient) || (!!person?.plural && d.recipient.trim() === person.name);
    }
    if (!this.chosen.sender) d.we = severalSign(d.senders);
    if (!(d.headline + d.message + d.closing).trim() || this.ownText()) return;
    const fits = () =>
      fitting(this.texts().topics, this.relation()).some((t) => t.groups.some((g) => g.texts.some((x) => pair(x) === pair(d))));
    const untouched = pair(d) === this.automatic && pair(this.suggested()) !== this.automatic;
    if (this.texts() !== before || untouched || (another && !d.id && !fits())) this.useSuggestion();
  }
  private suggested() {
    return suggestion(this.d, this.relation(), pair(this.d) === this.automatic ? null : undefined);
  }
  /** A new card starts with the language and the form of address saved with the person. */
  private adopt() {
    if (this.d.id) return;
    const { language = "de", formal = false } = this.person() ?? {};
    if (!this.chosen.language) this.d.language = this.languages().includes(language) ? language : "de";
    if (!this.chosen.address) this.d.formal = formal && !this.kind().informal;
  }
  /** Someone with a birthday entry is about to be entered by hand a second time. */
  alreadySaved() {
    return this.d.person === null ? savedAs(this.d.recipient, this.people()) : undefined;
  }
  useSaved(id: number) {
    this.aside = null;
    this.pickPerson(id);
  }
  pickAddress(address: Address) {
    const before = this.address();
    const { title } = this.addresses().find((a) => a.id === before)!;
    this.chosen.address = true;
    if (address === this.address()) return;
    this.d.formal = address === "formal";
    if (address !== "formal") this.d.plural = address === "several";
    this.follow(title);
  }
  pickWriter(we: boolean) {
    this.chosen.sender = true;
    if (we === this.d.we) return;
    const { title } = this.writers().find((w) => w.we !== we)!;
    this.d.we = we;
    this.follow(title);
  }
  card(): Card {
    const { kind } = this.d;
    const animal = this.app.state()?.holidays?.find((h) => h.kind === kind)?.animal;
    return { ...this.d, animal, name: this.d.recipient.trim() || this.person()?.name || "" };
  }

  // The date. Holidays have none to choose; the server knows theirs.
  chosenDate() {
    return ["yearly", "once", "either"].includes(this.kind().dates);
  }
  days() {
    const { year, month } = this.d;
    return year ? daysIn(month).slice(0, new Date(year, month, 0).getDate()) : daysIn(month);
  }
  /** A day the new month does not have is asked for again instead of moved. */
  fitDay() {
    if (this.d.day > this.days().length) this.d.day = 0;
  }
  often() {
    return this.d.year !== null ? "once" : this.d.every > 1 ? "rarely" : "yearly";
  }
  repeat(often: string) {
    const now = new Date().getFullYear();
    this.d.year = often === "once" ? now : null;
    this.d.every = often === "rarely" ? 5 : 1;
    this.d.since = often === "rarely" ? now + 1 : null;
    if (often === "once") this.pickPattern("day");
    this.fitDay();
  }
  /** "Alle 7 Jahre" stays in the list if it came from somewhere else. */
  pauses() {
    return pauses.includes(this.d.every) ? pauses : [...pauses, this.d.every].sort((a, b) => a - b);
  }
  firstYears() {
    const first = Math.min(new Date().getFullYear(), this.d.since ?? Infinity);
    return Array.from({ length: Math.max(this.d.every, (this.d.since ?? 0) - first) + 1 }, (_, i) => first + i);
  }

  // A fixed day, a weekday of a month, or a distance to Easter.
  numbers = numbers;
  weekdaysOf = weekdaysOf;
  pattern(): Pattern {
    return !this.d.rule ? "day" : this.d.rule.startsWith("easter") ? "easter" : "weekday";
  }
  pickPattern(pattern: Pattern) {
    if (pattern === this.pattern()) return;
    // The day kept with a rule is only this year's date.
    if (this.d.rule) this.d.day = 0;
    this.d.rule = { day: "", weekday: "1-sat", easter: "easter+0" }[pattern];
  }
  pickPart(part: 0 | 1, value: string) {
    const parts = this.d.rule.split("-");
    parts[part] = value;
    this.d.rule = parts.join("-");
  }
  easterDays() {
    return easterDays(this.d.rule);
  }
  /** What the server needs to work out the dates, or nothing while something is missing. */
  timing() {
    const { id, kind, region, person, zone, early, remind } = this.d;
    // Half a time zone, still being typed, is none.
    const known = zone === this.openedZone || this.app.zones.includes(zone.trim());
    if (!this.dated() || (person === null && !known)) return "";
    return JSON.stringify({
      ...(id ? { id } : {}), kind, region, ...this.when(), early, remind,
      ...(person === null ? { zone: zone.trim() } : { person }),
    });
  }
  private dated() {
    const { day, month } = this.d;
    if (!this.chosenDate() || this.pattern() === "easter") return true;
    return !!month && (this.pattern() === "weekday" || !!day);
  }
  private when() {
    const { day, month, year, rule, every, since } = this.d;
    return this.chosenDate()
      ? { day, month, year, rule, every, since }
      : { day: null, month: null, year: null, rule: "", every: 1, since: null };
  }
  // Changing the occasion or the language. Templates follow on their own,
  // words someone wrote stay until they decide.
  question = signal<string | null>(null);
  /** The question appears next to what was changed, not somewhere off the screen. */
  askedAt = signal<"kind" | "voice">("kind");
  private follow(before: string, at: "kind" | "voice" = "voice") {
    this.askedAt.set(at);
    const d = this.d;
    if (!this.kind().designs.includes(d.theme)) d.theme = this.kind().designs[0];
    if (!this.ownText()) this.useSuggestion();
    else this.question.set(before);
  }
  pickKind(kind: OccasionKind) {
    const d = this.d;
    const before = occasionTitle(d);
    const hadDate = this.chosenDate();
    d.kind = kind;
    // The date of a holiday says nothing about when a wedding was.
    if (!hadDate && this.chosenDate()) d.day = d.month = 0;
    const dates = this.kind().dates;
    if (dates !== "either") this.pickPattern("day");
    if (dates !== "either" && dates !== "yearly") {
      d.every = 1;
      d.since = null;
    }
    if (dates === "once") d.year ??= new Date().getFullYear();
    else if (dates !== "either") d.year = null;
    if (this.chosenDate()) this.fitDay();
    if (!this.labelled()) d.label = "";
    d.region = kind === "fathersday" ? "de" : "";
    if (!this.languages().includes(d.language)) d.language = "de";
    if (this.kind().informal) d.formal = false;
    this.adopt();
    // Cards for the new year fit the turn of the year as they are.
    if (this.converting()) return this.question.set(null);
    this.follow(before, "kind");
  }
  /** A card from when New Year's Day was an occasion of its own, being moved. */
  converting() {
    return this.saved === "newyear" && this.d.kind === "silvester";
  }
  pickLanguage(language: Language) {
    const before = this.languageName(this.d.language);
    this.chosen.language = true;
    this.d.language = language;
    this.follow(before);
  }
  reminderSummary() {
    return choiceText(this.d, "am Tag selbst");
  }
  labelled() {
    return this.d.kind === "custom" || this.d.kind === "milestone";
  }
  ownText() {
    const { headline, message, closing } = this.d;
    return (
      (!!(headline.trim() || message.trim()) && !templates.has(pair(this.d))) ||
      (!!closing.trim() && !closings.has(closing.trim()))
    );
  }
  keepText() {
    this.question.set(null);
  }

  // A template replaces the text; the last draft can come back.
  previous: Text | null = null;
  useSuggestion() {
    const { headline, message, closing } = this.d;
    // A subject this form has no texts for would be lost without a word.
    const topic = templates.get(pair(this.d))?.topic;
    const automatic = pair(this.d) === this.automatic;
    const text = this.suggested();
    const lost = !!topic && !automatic && !fitting(this.texts().topics, this.relation()).some((t) => t.name === topic);
    const keep = this.ownText() || lost;
    Object.assign(this.d, text);
    if (automatic) this.automatic = pair(this.d);
    this.previous = keep ? { headline, message, closing } : null;
    this.question.set(null);
  }
  apply(text: { headline: string; message: string }) {
    const { headline, message, closing } = this.d;
    if (this.ownText()) this.previous = { headline, message, closing };
    Object.assign(this.d, text);
  }
  undo() {
    Object.assign(this.d, this.previous);
    this.previous = null;
  }

  /** What still keeps the occasion from being saved, in words. */
  missing() {
    const { person, recipient, zone, label, senders } = this.d;
    const own = person === null;
    const gaps = [
      this.labelled() && !label.trim() && "Bezeichnung",
      !this.dated() && (this.pattern() === "weekday" ? "Monat" : "Datum"),
      !own && !this.person() && "Person",
      own && !recipient.trim() && "Name auf der Karte",
      own && !zone.trim() && "Zeitzone",
      !sendersReady(senders) && "Name zur Unterschrift",
    ].filter((gap) => !!gap);
    return gaps.length ? "Es fehlt noch: " + gaps.join(", ") + "." : "";
  }
  async save() {
    if (this.busy() || this.missing()) return;
    this.busy.set(true);
    const { person, zone, ...rest } = this.d;
    const ok = await this.app.request("occasions/save", {
      ...rest,
      ...this.when(),
      ...(person === null ? { zone } : { person }),
      senders: finished(this.d.senders),
    });
    this.busy.set(false);
    if (!ok) return;
    this.leave();
    this.app.info.set("Anlass gespeichert.");
  }
  close() {
    if (this.app.leaving()) this.leave();
  }
  private leave() {
    this.app.leaveOccasion();
  }
}
