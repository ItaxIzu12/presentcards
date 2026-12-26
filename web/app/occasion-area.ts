import { Component, ElementRef, OnInit, computed, effect, inject, signal, untracked, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { APP } from "./app-ref";
import { inline, sealOf, lastDay, lastHour, zoneCity } from "./dates";
import { CardOptions } from "./card-options";
import { Greeting } from "./greeting";
import { categories, isHoliday, kindOf, kinds, occasionDesign, type OccasionKind } from "./occasion-cards";
import { draftOf, newOccasion } from "./occasion-editor";
import { longDay } from "./notice";
import { cardOf, events, occasionTitle, type Addressed, type Event } from "./occasion-names";
import { Toast } from "./toast";
import type { Occasion } from "./types";

/** The occasions area: one event after the other, with a card for each recipient. */
@Component({
  selector: "pc-occasion-area",
  imports: [CardOptions, Greeting, NgTemplateOutlet, Toast],
  templateUrl: "occasion-area.html",
})
export class OccasionArea implements OnInit {
  app = inject(APP);
  title = occasionTitle;
  cardOf = cardOf;
  categories = categories;
  /** The chosen category, or "" for all of them. */
  category = signal("");

  private all = computed(() => events(this.app.state()));
  /** Only categories that hold something are worth a filter. */
  used = computed(() =>
    categories.filter((c) => this.all().some((e) => kindOf(e.kind).category === c.id)),
  );
  private shown = computed(() => {
    const chosen = this.used().some((c) => c.id === this.category()) ? this.category() : "";
    return this.all().filter((e) => !chosen || kindOf(e.kind).category === chosen);
  });
  coming = computed(() => this.shown().filter((e) => !e.cards[0].occasion.past));
  past = computed(() => this.shown().filter((e) => e.cards[0].occasion.past));

  constructor() {
    // A notification or another area asked for one card.
    effect(() => {
      const id = this.app.occasionWanted();
      if (!id || !this.app.state()?.user) return;
      untracked(() => {
        const entry = this.all().flatMap((e) => e.cards).find((c) => c.occasion.id === id);
        this.app.occasionWanted.set(0);
        if (entry) setTimeout(() => this.preview(entry));
      });
    });
    // One reminder counts for all cards of a holiday, so it leads to all of them.
    effect(() => {
      const holiday = this.app.holidayWanted();
      if (!holiday || !this.app.state()?.user) return;
      untracked(() => {
        const event = this.coming().find((e) => this.holidayOf(e) === holiday);
        this.app.holidayWanted.set("");
        if (event)
          setTimeout(() => {
            const heading = document.getElementById(this.headingId(event));
            heading?.scrollIntoView({ block: "center" });
            heading?.focus({ preventScroll: true });
          });
      });
    });
  }
  ngOnInit() {
    history.replaceState(null, "", "/#occasions");
  }

  /** "christmas", "fathersday-at", as holidays.py names them. */
  holidayOf({ kind, cards }: Event) {
    const { region } = cards[0].occasion;
    return region ? kind + "-" + region : kind;
  }

  headingId(e: Event) {
    return "event-" + e.cards[0].occasion.id;
  }

  // Wording
  inline = inline;
  kindsIn(category: string) {
    const off = this.app.state()?.hiddenHolidays ?? [];
    return kinds.filter((k) => k.category === category && !k.retired && !off.includes(k.id));
  }
  dated(c: Addressed) {
    return { ...c.occasion, zone: c.zone };
  }
  active(c: Addressed) {
    return !c.occasion.past && this.app.active(this.dated(c));
  }
  /** "Morgen ist Weihnachten" */
  headline(e: Event) {
    const when = this.app.when(this.dated(e.cards[0]));
    if (e.cards[0].occasion.label) return when + ": " + e.title;
    const title = kindOf(e.kind).short ?? e.title;
    return /^(Noch|Vorbei)/.test(when) ? title + ", " + inline(when) : when + " ist " + title;
  }
  date(c: Addressed, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
    // The day itself: a card for Chinese New Year opens on the eve.
    const { on, start } = c.occasion;
    return on
      ? new Date(on + "T12:00:00Z").toLocaleDateString("de-DE", { timeZone: "UTC", ...options })
      : new Date(start).toLocaleDateString("de-DE", { timeZone: c.zone, ...options });
  }
  opening(c: Addressed) {
    const hour = lastHour(this.dated(c));
    // A time only means something with its place.
    const place = c.zone === this.app.zone ? "" : " (Ortszeit " + zoneCity(c.zone) + ")";
    const last = lastDay(this.dated(c)) + (hour && ", " + hour + place);
    if (this.active(c)) return "Der Kartenlink gilt bis " + last + ".";
    if (c.occasion.kind === "chunjie") return this.date(c) + ". Der Kartenlink gilt vom Vorabend bis " + last + ".";
    const first = this.date(c, { day: "numeric", month: "long" });
    return this.date(c) + "." + (first === last ? "" : " Der Kartenlink gilt bis " + last + ".");
  }
  written(o: Occasion) {
    return !!(o.headline || o.message);
  }
  initial(c: Addressed) {
    return sealOf(cardOf(c).name);
  }
  trim(o: Occasion) {
    return "trim-" + occasionDesign(o.theme).trim;
  }
  /** Christmas goes to many people; a wedding anniversary does not. */
  repeatable(e: Event) {
    return isHoliday(e.kind) && !kindOf(e.kind).retired;
  }
  /** The next holidays someone wants to see and has no card for yet. */
  suggested() {
    const state = this.app.state();
    const taken = new Set<string>([...this.all().map((e) => e.kind), ...(state?.hiddenHolidays ?? [])]);
    return (state?.holidays ?? [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((h) => !taken.has(h.kind) && taken.add(h.kind))
      .slice(0, 3)
      .map((h) => ({ ...h, title: kindOf(h.kind).title, day: longDay(h.date) }));
  }

  // Actions
  add(kind: OccasionKind, e?: Event) {
    const people = this.app.state()?.people ?? [];
    const taken = new Set(e?.cards.map((c) => c.person?.id));
    // Nobody left, or nobody saved at all: a recipient of its own.
    const person = people.find((p) => !taken.has(p.id));
    this.app.occasionDraft.set(newOccasion(kind, person?.id ?? null, this.app.zone));
    window.scrollTo(0, 0);
  }
  /** The occasion most people add next: the holiday ahead that is not there yet. */
  addNext() {
    this.add(this.suggested()[0]?.kind ?? "wedding");
  }
  edit(c: Addressed) {
    this.closePreview();
    this.app.occasionDraft.set(draftOf(c));
    window.scrollTo(0, 0);
  }
  share(c: Addressed) {
    return this.app.share(c.occasion, false);
  }
  async remove(c: Addressed) {
    if (!confirm(`„${occasionTitle(c.occasion)}“ für ${c.name} und die Karte dazu löschen? Das lässt sich nicht rückgängig machen.`)) return;
    if (await this.app.request("occasions/delete", { id: c.occasion.id })) {
      this.closePreview();
      this.app.info.set("Anlass gelöscht.");
    }
  }
  async renew(c: Addressed) {
    if (!confirm("Link erneuern? Der bisherige Kartenlink funktioniert danach nicht mehr.")) return;
    if (await this.app.request("occasions/renew", { id: c.occasion.id }))
      this.app.info.set("Der alte Link ist ungültig.");
  }

  // The card in a dialog, as for birthdays.
  private dialog = viewChild<ElementRef<HTMLDialogElement>>("dialog");
  private previewId = signal(0);
  previewed = computed(() =>
    this.all().flatMap((e) => e.cards).find((c) => c.occasion.id === this.previewId()) ?? null,
  );
  preview(c: Addressed) {
    this.previewId.set(c.occasion.id);
    this.app.previewOpen.set(true);
    const dialog = this.dialog()?.nativeElement;
    if (dialog && !dialog.open) dialog.showModal();
  }
  closePreview() {
    this.dialog()?.nativeElement.close();
  }
  closed() {
    this.previewId.set(0);
    this.app.previewOpen.set(false);
  }
  backdrop(event: MouseEvent) {
    if (event.target === event.currentTarget) this.closePreview();
  }
}
