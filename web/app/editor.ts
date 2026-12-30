import { AfterViewInit, Component, ElementRef, Input, OnDestroy, OnInit, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { birthdayWords } from "./birthday-words";
import { choices, designName, rotate, upcoming } from "./designs";
import { daysIn, inline, keepDay, monthNames, validDate } from "./dates";
import { Greeting } from "./greeting";
import { Library } from "./library";
import { addressesOf, addressOf, languageHint, languageName, unchecked, voiceHint, writersOf } from "./language-names";
import { birthdayLanguages, langTag, type Language } from "./languages";
import { isHoliday, kindOf } from "./occasion-cards";
import { draftOf, newOccasion } from "./occasion-editor";
import { occasionTitle } from "./occasion-names";
import { namesSeveral, severalSign } from "./occasion-names";
import { fitting, startOf } from "./fitting";
import { groupsOf, namesakes, relations, relationTitle, relationTopic, type RelationKind } from "./relations";
import { Scene } from "./scene";
import { ReminderChoice, choiceText } from "./reminder-choice";
import { Senders } from "./senders";
import { sendersReady } from "./signers";
import type { Occasion, Person } from "./types";
import { ZoneField } from "./zone-field";
import { birthdayForm, birthdayTexts, everyBirthdaySet } from "../birthday-library";

const pair = (t: { headline?: string; message: string }) => (t.headline ?? "").trim() + "\n" + t.message.trim();
/** Every birthday template and where it stands, to tell them from words someone wrote. */
const templates = new Map(
  everyBirthdaySet.flatMap((topics) =>
    topics.flatMap((t) =>
      t.groups.flatMap((g) => g.texts.map((x, variant) => [pair(x), { topic: t.name, tone: g.tone, variant }] as const)),
    ),
  ),
);

/** Name, birthday and time zone first; everything else on demand. */
@Component({
  selector: "pc-editor",
  imports: [FormsModule, Greeting, Library, Scene, Senders, ZoneField, ReminderChoice],
  templateUrl: "editor.html",
})
export class Editor implements OnInit, AfterViewInit, OnDestroy {
  app = inject(APP);
  @Input({ required: true }) p!: Person;
  choices = choices;
  /** Editions that are no longer offered, kept by those who have them. */
  earlier: Record<string, number> = { luxury: 4, all: 9, all2: 12 };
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
    // A new person already has a text if the card comes from the demo.
    const brought = !this.p.id && !!this.p.message;
    this.writing = (!!this.p.id || brought) && !this.gathered;
    this.voice = this.spoken();
    // What was saved differently from the suggestion was somebody's decision.
    if (this.p.id)
      this.chosen = {
        address: !!this.p.formal || !!this.p.plural !== namesSeveral(this.p.name),
        sender: !!this.p.we !== severalSign(this.p.senders ?? []),
      };
    this.opened = brought ? "" : JSON.stringify(this.p);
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
    return birthdayTexts(this.p.language, this.p);
  }
  standard() {
    return birthdayWords(this.p.language, this.p);
  }
  private spoken() {
    return this.p.language + " " + birthdayForm(this.p.language, this.p);
  }
  /** From then on neither the name nor the signatures decide any more. */
  private chosen = { address: false, sender: false };
  /** The note on words that may not fit appears next to what was changed. */
  noteAt: "voice" | "senders" = "voice";
  address() {
    return addressOf("birthday", this.p.language, this.p);
  }
  addresses() {
    return addressesOf("birthday", this.p.language);
  }
  writers() {
    return writersOf(this.p.language);
  }
  languages = birthdayLanguages;
  languageName = languageName;
  languageHint = languageHint;
  voiceHint = voiceHint;
  langTag = langTag;
  /** Texts nobody who grew up with the language has read yet. */
  unchecked() {
    return unchecked.includes(this.p.language ?? "de");
  }
  pickLanguage(language: Language) {
    this.change(() => (this.p.language = language));
  }
  pickAddress(address: "one" | "several" | "formal") {
    this.chosen.address = true;
    this.change(() => {
      this.p.formal = address === "formal";
      if (address !== "formal") this.p.plural = address === "several";
    });
  }
  pickWriter(we: boolean) {
    this.chosen.sender = true;
    this.change(() => (this.p.we = we));
  }
  /** "ihr" for a name like "Lena & Tom", "wir" for more than one signature. */
  suggestVoice(at: "voice" | "senders") {
    this.change(() => {
      if (!this.chosen.address) this.p.plural = namesSeveral(this.p.name);
      if (!this.chosen.sender) this.p.we = severalSign(this.p.senders ?? []);
    }, at);
  }
  /** A template follows the new form, words someone wrote stay. */
  private change(how: () => void, at: "voice" | "senders" = "voice") {
    const before = this.spoken();
    how();
    if (this.spoken() === before) return;
    this.noteAt = at;
    const place = templates.get(pair(this.p));
    const holds = (topics: ReturnType<Editor["topics"]>) =>
      topics.some((t) => t.groups.some((g) => g.texts.some((x) => pair(x) === pair(this.p))));
    if (!place || holds(this.topics())) return;
    const topics = fitting(this.topics(), this.p.relation);
    const { groups } = topics.find((t) => t.name === place.topic) ?? topics[0]!;
    const { texts } = groups.find((g) => g.tone === place.tone) ?? groups[startOf(groups, this.p.relation)]!;
    this.applyWish(texts[place.variant] ?? texts[0]!);
  }
  /** The form the words on the card were last written in. */
  written() {
    this.voice = this.spoken();
  }
  /** Words someone wrote are never changed, so they may no longer fit. */
  textToCheck() {
    return this.spoken() !== this.voice && !!(this.p.headline?.trim() || this.p.message.trim()) && !templates.has(pair(this.p));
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
    const { language, formal, plural, we } = this.p;
    const german = language === "de" || !language;
    const address = formal ? "Anrede mit „Sie“" : plural ? "Anrede mit „ihr“" : "";
    return (
      [relationTitle(this.p), german ? address : "Karte auf " + languageName(language), we && writersOf(language).length ? "von mehreren" : ""]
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
    return choiceText(this.p, "am Geburtstag");
  }

  // A template replaces both text fields; the last draft can come back.
  previous: { headline: string; message: string } | null = null;
  applyWish(text: { headline: string; message: string }) {
    this.previous = { headline: this.p.headline ?? "", message: this.p.message };
    Object.assign(this.p, text);
    this.written();
  }
  undoWish(p: Person) {
    if (this.previous) Object.assign(p, this.previous);
    this.previous = null;
  }
}
