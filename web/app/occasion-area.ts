import { Component, ElementRef, OnInit, computed, effect, inject, signal, untracked, viewChild } from "@angular/core";
import { NgTemplateOutlet } from "@angular/common";
import { APP } from "./app-ref";
import { inline, sealOf, lastDay, lastHour, zoneCity } from "./dates";
import { Greeting } from "./greeting";
import { categories, kindOf, kinds, occasionDesign, type OccasionKind } from "./occasion-cards";
import { draftOf, newOccasion } from "./occasion-editor";
import { cardOf, events, occasionTitle, type Event } from "./occasion-names";
import { Toast } from "./toast";
import type { Occasion } from "./types";

type Entry = Event["cards"][number];

/** The occasions area: one event after the other, with a card for each person. */
@Component({
  selector: "pc-occasion-area",
  imports: [Greeting, NgTemplateOutlet, Toast],
  templateUrl: "occasion-area.html",
})
export class OccasionArea implements OnInit {
  app = inject(APP);
  title = occasionTitle;
  cardOf = cardOf;
  categories = categories;
  /** The chosen category, or "" for all of them. */
  category = signal("");

  private all = computed(() => events(this.app.state()?.people ?? []));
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
  }
  ngOnInit() {
    history.replaceState(null, "", "/#occasions");
  }

  // Wording
  inline = inline;
  kindsIn(category: string) {
    return kinds.filter((k) => k.category === category);
  }
  dated(c: Entry) {
    return { ...c.occasion, zone: c.person.zone };
  }
  active(c: Entry) {
    return !c.occasion.past && this.app.active(this.dated(c));
  }
  /** "Morgen ist Weihnachten" */
  headline(e: Event) {
    const when = this.app.when(this.dated(e.cards[0]));
    if (e.cards[0].occasion.label) return when + ": " + e.title;
    return when.startsWith("Noch") ? e.title + ", " + inline(when) : when + " ist " + e.title;
  }
  date(c: Entry, options: Intl.DateTimeFormatOptions = { weekday: "long", day: "numeric", month: "long" }) {
    return new Date(c.occasion.start).toLocaleDateString("de-DE", { timeZone: c.person.zone, ...options });
  }
  opening(c: Entry) {
    const hour = lastHour(this.dated(c));
    // A time only means something with its place.
    const place = c.person.zone === this.app.zone ? "" : " (Ortszeit " + zoneCity(c.person.zone) + ")";
    const last = lastDay(this.dated(c)) + (hour && ", " + hour + place);
    if (this.active(c)) return "Der Kartenlink gilt bis " + last + ".";
    const first = this.date(c, { day: "numeric", month: "long" });
    return this.date(c) + "." + (first === last ? "" : " Der Kartenlink gilt bis " + last + ".");
  }
  written(o: Occasion) {
    return !!(o.headline || o.message);
  }
  initial(c: Entry) {
    return sealOf(cardOf(c.person, c.occasion).name);
  }
  trim(o: Occasion) {
    return "trim-" + occasionDesign(o.theme).trim;
  }
  /** Christmas goes to many people; a wedding anniversary does not. */
  repeatable(e: Event) {
    return kindOf(e.kind).category === "holidays";
  }

  // Actions
  add(kind: OccasionKind, e?: Event) {
    const people = this.app.state()?.people ?? [];
    const taken = new Set(e?.cards.map((c) => c.person.id));
    const person = people.find((p) => !taken.has(p.id)) ?? people[0];
    this.app.occasionDraft.set(newOccasion(kind, person.id!));
    window.scrollTo(0, 0);
  }
  /** The occasion most people add next: the holiday ahead that is not there yet. */
  addNext() {
    const has = (kind: string) => this.all().some((e) => e.kind === kind);
    this.add(has("christmas") ? "wedding" : "christmas");
  }
  edit(c: Entry) {
    this.closePreview();
    this.app.occasionDraft.set(draftOf(c.person, c.occasion));
    window.scrollTo(0, 0);
  }
  share(c: Entry) {
    return this.app.share(c.occasion, false);
  }
  async remove(c: Entry) {
    if (!confirm(`„${occasionTitle(c.occasion)}“ von ${c.person.name} und die Karte dazu löschen?`)) return;
    if (await this.app.request("occasions/delete", { id: c.occasion.id })) {
      this.closePreview();
      this.app.info.set("Anlass gelöscht.");
    }
  }
  async renew(c: Entry) {
    if (!confirm("Bisherigen Link ungültig machen?")) return;
    if (await this.app.request("occasions/renew", { id: c.occasion.id }))
      this.app.info.set("Der alte Link ist ungültig.");
  }

  // The card in a dialog, as for birthdays.
  private dialog = viewChild<ElementRef<HTMLDialogElement>>("dialog");
  private previewId = signal(0);
  previewed = computed(() =>
    this.all().flatMap((e) => e.cards).find((c) => c.occasion.id === this.previewId()) ?? null,
  );
  preview(c: Entry) {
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
