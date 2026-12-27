import { AfterViewInit, Component, ElementRef, Input, OnDestroy, OnInit, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { birthdayWords } from "./birthday-words";
import { choices, designName, rotate, upcoming } from "./designs";
import { daysIn, inline, keepDay, monthNames, validDate } from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { isHoliday, kindOf } from "./occasion-cards";
import { draftOf, newOccasion } from "./occasion-editor";
import { occasionTitle } from "./occasion-names";
import { groupsOf, namesakes, relations, relationTitle, relationTopic, type RelationKind } from "./relations";
import { Scene } from "./scene";
import { Senders } from "./senders";
import { sendersReady } from "./signers";
import type { Occasion, Person } from "./types";
import { ZoneField } from "./zone-field";
import { birthdayTexts } from "../wishes";

/** Name, birthday and time zone first; everything else on demand. */
@Component({
  selector: "pc-editor",
  imports: [FormsModule, Greeting, Library, Scene, Senders, ZoneField],
  templateUrl: "editor.html",
})
export class Editor implements OnInit, AfterViewInit, OnDestroy {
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
  /** Someone who added an occasion sees it in its place. */
  gathered = false;
  busy = signal(false);
  private opened = "";
  private voice = "";
  private title = viewChild<ElementRef<HTMLElement>>("title");
  ngOnInit() {
    this.gathered = this.app.cameBack;
    this.app.cameBack = false;
    this.writing = !!this.p.id && !this.gathered;
    this.voice = this.spoken();
    this.opened = JSON.stringify(this.p);
    this.app.unsaved = () => JSON.stringify(this.p) !== this.opened;
  }
  ngOnDestroy() {
    this.app.unsaved = () => false;
  }
  ngAfterViewInit() {
    this.title()?.nativeElement.focus({ preventScroll: true });
  }

  close() {
    if (this.app.leaving()) this.app.back();
  }
  async save() {
    if (this.busy() || this.missing()) return;
    this.busy.set(true);
    await this.app.saveGreeting(this.p);
    this.busy.set(false);
  }
  /** What still keeps the person from being saved, in words. */
  missing() {
    const { name, zone, senders } = this.p;
    const gaps = [
      !name.trim() && "Name",
      !validDate(this.p) && "Geburtstag",
      !zone.trim() && "Zeitzone",
      this.p.relation === "custom" && !this.p.relationLabel?.trim() && "Bezeichnung der Beziehung",
      !sendersReady(senders) && "Name zur Unterschrift",
    ].filter((gap) => !!gap);
    return gaps.length ? "Es fehlt noch: " + gaps.join(", ") + "." : "";
  }
  leapDay() {
    return this.p.day === 29 && this.p.month === 2;
  }

  // The same person twice
  /** The entry that is probably meant: with the same birthday, or only the same name. */
  known() {
    const found = namesakes(this.p, this.people())[0];
    // Someone who is only being edited has always had this name.
    return found && (found.exact || !this.p.id) ? found : null;
  }
  open(other: Person) {
    if (!this.app.leaving()) return;
    this.app.error.set("");
    this.app.change(other);
  }
  private people() {
    return this.app.state()?.people ?? [];
  }

  // Relation, language and form of address
  relations = relations;
  relationTitle = relationTitle;
  relationTopic = relationTopic;
  /** Categories of this account, without the usual ones. */
  ownGroups() {
    return groupsOf(this.people().filter((p) => p.relation === "custom"));
  }
  pickRelation(value: string) {
    const [kind, label] = value.split(":");
    this.p.relation = kind as RelationKind | "";
    this.p.relationLabel = label ?? "";
  }
  /** What the list has selected: a category of its own counts once someone else has it. */
  relationValue() {
    const { relation, relationLabel } = this.p;
    if (relation !== "custom") return relation ?? "";
    return this.ownGroups().includes(relationLabel ?? "") && !this.naming ? "custom:" + relationLabel : "custom";
  }
  naming = false;
  topics() {
    return birthdayTexts(this.p.language, this.p.formal);
  }
  standard() {
    return birthdayWords(this.p.language, this.p.formal);
  }
  private spoken() {
    return this.p.language === "en" ? "en" : this.p.formal ? "formal" : "de";
  }
  /** Words someone wrote are never changed, so they may no longer fit. */
  textToCheck() {
    return this.spoken() !== this.voice && !!(this.p.headline?.trim() || this.p.message.trim());
  }

  // Occasions of this person
  occasions() {
    const now = (this.people().find((p) => p.id === this.p.id)?.occasions ?? []).slice();
    return now.sort((a, b) => Number(a.past) - Number(b.past) || a.start.localeCompare(b.start));
  }
  occasionTitle = occasionTitle;
  occasionWhen(o: Occasion) {
    return o.past ? "vorbei" : o.day + ". " + monthNames[o.month - 1] + ", " + inline(this.app.when({ ...o, zone: this.p.zone }));
  }
  openOccasion(o: Occasion) {
    this.app.openOccasion(this.p, draftOf({ person: this.p, name: this.p.name, zone: this.p.zone, occasion: o }));
  }
  /** Begins with the next holiday this person has no card for. */
  addOccasion() {
    const state = this.app.state();
    const taken: string[] = [...this.occasions().map((o) => o.kind), ...(state?.hiddenHolidays ?? [])];
    const next = (state?.holidays ?? [])
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .find((h) => isHoliday(h.kind) && !kindOf(h.kind).informal && !taken.includes(h.kind));
    this.app.openOccasion(this.p, newOccasion(next?.kind ?? "wedding", this.p.id!, this.p.zone));
  }

  // What a closed section holds
  relationSummary() {
    const { language, formal } = this.p;
    return (
      [relationTitle(this.p), language === "en" ? "Karte auf Englisch" : formal ? "Anrede mit „Sie“" : ""]
        .filter(Boolean)
        .join(", ") || "Keine Angabe"
    );
  }
  occasionSummary() {
    const titles = this.occasions().filter((o) => !o.past).map(occasionTitle);
    return titles.length > 3 ? titles.length + " Anlässe" : titles.join(", ") || "Noch keine";
  }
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
