import { Component, Input, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { daysIn, monthNames, zoneCity } from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { Senders } from "./senders";
import { copySenders, finished, sendersReady } from "./signers";
import { categories, kindOf, kinds, occasionDesigns, wordingOf, type Language, type OccasionKind } from "./occasion-cards";
import { addressed, namesSeveral, occasionTitle, openingText, type Addressed } from "./occasion-names";
import { OccasionMotif } from "./symbols";
import type { Card, Occasion } from "./types";
import { ZoneField } from "./zone-field";
import { occasionTexts } from "../occasion-texts";
import { pluralTexts } from "../occasion-texts-plural";

type Text = { headline: string; message: string; closing: string };
export type OccasionDraft = Pick<
  Occasion,
  "kind" | "label" | "day" | "month" | "region" | "recipient" | "theme" | "language" | "plural" | "headline" | "message" | "closing" | "senders"
> & {
  id?: number;
  person: number | null; // null: a recipient of its own, with this name and time zone
  zone: string;
  year: number | null; // only for something that happens once
  occurrence?: number; // the card this was opened for
};

const pair = (t: { headline: string; message: string }) => t.headline.trim() + "\n" + t.message.trim();
const everyText = [...Object.values(occasionTexts).flatMap((languages) => Object.values(languages)), ...Object.values(pluralTexts)];
/** Every template there is, to tell them from words someone wrote. */
const templates = new Set(everyText.flatMap((set) => set.topics.flatMap((t) => t.groups.flatMap((g) => g.texts.map(pair)))));
const closings = new Set(everyText.flatMap((set) => set.closings));

/** A new occasion with a matching design and text already in place. */
export function newOccasion(kind: OccasionKind, person: number | null, zone: string): OccasionDraft {
  const today = new Date();
  const d: OccasionDraft = {
    person, zone, kind, label: "", day: today.getDate(), month: today.getMonth() + 1,
    year: kindOf(kind).dates === "once" ? today.getFullYear() : null,
    region: kind === "fathersday" ? "de" : "", recipient: "", language: "de", plural: false,
    theme: kindOf(kind).designs[0], headline: "", message: "", closing: "", senders: [],
  };
  return Object.assign(d, suggestion(d));
}
export function draftOf({ person, zone, occasion: o }: Addressed): OccasionDraft {
  return {
    id: o.id, person: person?.id ?? null, zone, kind: o.kind, label: o.label, day: o.day, month: o.month,
    year: o.once ? o.year : null, region: o.region, recipient: o.recipient, theme: o.theme,
    language: o.language, plural: o.plural, headline: o.headline, message: o.message, closing: o.closing,
    senders: copySenders(o.senders),
    // After an event that is over, a new date makes it a new card.
    ...(o.past ? {} : { occurrence: o.year }),
  };
}
type Wanted = Pick<OccasionDraft, "kind" | "language" | "plural">;
function textsFor({ kind, language, plural }: Wanted) {
  return (plural && language === "de" && pluralTexts[kind]) || occasionTexts[kind][language];
}
function suggestion(d: Wanted): Text {
  const set = textsFor(d);
  return { ...set.topics[0].groups[0].texts[0], closing: set.closings[0] };
}

/** Adding or editing an occasion: who, what, when, and the card for it. */
@Component({
  selector: "pc-occasion-editor",
  imports: [FormsModule, Greeting, Library, OccasionMotif, Senders, ZoneField],
  templateUrl: "occasion-editor.html",
})
export class OccasionEditor implements OnInit {
  app = inject(APP);
  @Input({ required: true }) d!: OccasionDraft;
  categories = categories;
  monthNames = monthNames;
  openingText = openingText;
  zoneCity = zoneCity;
  busy = signal(false);
  years = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() + i);
  private opened = "";
  /** Someone chose how to address the card. From then on the name no longer decides. */
  private chosen = false;
  /** The kind this occasion had when it was opened. */
  saved: OccasionKind | null = null;

  ngOnInit() {
    // Without a name of its own the card shows the person's, so the field does too.
    this.d.recipient ||= this.person()?.name ?? "";
    // A saved card stays as it is.
    if (this.d.id) this.chosen = this.d.plural !== namesSeveral(this.d.recipient);
    else this.addressByName();
    this.opened = JSON.stringify(this.d);
    this.saved = this.d.id ? this.d.kind : null;
  }
  people() {
    return this.app.state()?.people ?? [];
  }
  person() {
    return this.people().find((p) => p.id === this.d.person);
  }
  /** The name follows the person. Changing it afterwards only concerns this card. */
  pickPerson(id: number) {
    this.d.person = id;
    this.d.recipient = this.person()?.name ?? "";
    this.addressByName();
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
    this.addressByName();
  }
  kindsIn(category: string) {
    return kinds.filter((k) => k.category === category && (!k.retired || k.id === this.saved));
  }
  kind() {
    return kindOf(this.d.kind);
  }
  designs() {
    return occasionDesigns.filter((x) => this.kind().designs.includes(x.id));
  }
  texts() {
    return textsFor(this.d);
  }
  wording() {
    return wordingOf(this.d.kind, this.d.language, this.d.plural);
  }
  /** Couples are always two, and English has one word for both. */
  addressable() {
    return this.d.language === "de" && !!this.kind().plural;
  }
  /** Suggests "du" or "ihr" for the name. Only templates follow, without a question while someone types. */
  addressByName() {
    const plural = namesSeveral(this.d.recipient);
    if (this.chosen || plural === this.d.plural) return;
    this.d.plural = plural;
    const { headline, message, closing } = this.d;
    if (this.addressable() && (headline + message + closing).trim() && !this.ownText()) this.useSuggestion();
  }
  pickPlural(plural: boolean) {
    this.chosen = true;
    if (plural === this.d.plural) return;
    this.d.plural = plural;
    if (this.addressable()) this.follow(plural ? "Eine Person" : "Mehrere");
  }
  card(): Card {
    return { ...this.d, name: this.d.recipient.trim() || this.person()?.name || "" };
  }

  // The date. Holidays have none to choose; the server knows theirs.
  chosenDate() {
    return ["yearly", "once", "either"].includes(this.kind().dates);
  }
  days() {
    const { year, month } = this.d;
    return year ? daysIn(month).slice(0, new Date(year, month, 0).getDate()) : daysIn(month);
  }
  fitDay() {
    this.d.day = Math.min(this.d.day, this.days().length);
  }
  repeat(once: boolean) {
    this.d.year = once ? new Date().getFullYear() : null;
    this.fitDay();
  }
  /** "Donnerstag, 24. Dezember 2026", for a holiday that is already saved. */
  savedDate() {
    const saved = addressed(this.app.state()).find((c) => c.occasion.id === this.d.id);
    const o = saved?.occasion;
    if (!o || o.kind !== this.d.kind || o.region !== this.d.region) return "";
    return new Date(o.start).toLocaleDateString("de-DE", { dateStyle: "full", timeZone: saved.zone });
  }

  // Changing the occasion or the language. Templates follow on their own,
  // words someone wrote stay until they decide.
  question = signal<string | null>(null);
  private follow(before: string) {
    const d = this.d;
    if (!this.kind().designs.includes(d.theme)) d.theme = this.kind().designs[0];
    if (!this.ownText()) this.useSuggestion();
    else this.question.set(before);
  }
  pickKind(kind: OccasionKind) {
    const d = this.d;
    const before = occasionTitle(d);
    d.kind = kind;
    const dates = this.kind().dates;
    if (dates === "once") d.year ??= new Date().getFullYear();
    else if (dates !== "either") d.year = null;
    if (!this.labelled()) d.label = "";
    d.region = kind === "fathersday" ? "de" : "";
    // Cards for the new year fit the turn of the year as they are.
    if (this.converting()) return this.question.set(null);
    this.follow(before);
  }
  /** A card from when New Year's Day was an occasion of its own, being moved. */
  converting() {
    return this.saved === "newyear" && this.d.kind === "silvester";
  }
  pickLanguage(language: Language) {
    this.d.language = language;
    this.follow(language === "en" ? "Deutsch" : "Englisch");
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
    const own = this.ownText();
    Object.assign(this.d, suggestion(this.d));
    this.previous = own ? { headline, message, closing } : null;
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

  ready() {
    const { person, recipient, zone } = this.d;
    const addressed = person === null ? !!recipient.trim() && !!zone.trim() : !!this.person();
    return addressed && (!this.labelled() || !!this.d.label.trim()) && sendersReady(this.d.senders);
  }
  async save() {
    if (this.busy() || !this.ready()) return;
    this.busy.set(true);
    const { person, zone, ...rest } = this.d;
    const ok = await this.app.request("occasions/save", {
      ...rest,
      ...(person === null ? { zone } : { person }),
      senders: finished(this.d.senders),
    });
    this.busy.set(false);
    if (!ok) return;
    this.leave();
    this.app.info.set("Anlass gespeichert.");
  }
  close() {
    const changed = JSON.stringify(this.d) !== this.opened;
    if (!changed || confirm("Änderungen an diesem Anlass verwerfen?")) this.leave();
  }
  private leave() {
    this.app.occasionDraft.set(null);
    window.scrollTo(0, 0);
  }
}
