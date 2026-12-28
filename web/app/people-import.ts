import { AfterViewInit, Component, ElementRef, OnDestroy, OnInit, inject, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { monthNames } from "./dates";
import {
  FileProblem, datesOf, fromTable, guess, orderOf, read,
  type Column, type Found, type Left, type Mapping, type Order, type People, type Table,
} from "./people-files";
import { languageName } from "./language-names";
import { relationTitle, tidy } from "./relations";
import type { Person } from "./types";

type Row = Found & { id: number; chosen: boolean };
/** Why a row needs a look of its own before it is ticked. */
type Doubt = "" | "saved" | "twice" | "unsure";

const PAGE = 50;
/** Below the 16 KB the server accepts, and at most as many people as it takes at once. */
const BYTES = 12000;
const BATCH = 100;

/** People from a contact, calendar or table file: look, choose, then save. */
@Component({
  selector: "pc-people-import",
  imports: [FormsModule],
  templateUrl: "people-import.html",
})
export class PeopleImport implements OnInit, AfterViewInit, OnDestroy {
  app = inject(APP);
  monthNames = monthNames;
  relationTitle = relationTitle;
  languageName = languageName;
  busy = signal<"" | "reading" | "saving">("");
  problem = signal("");
  fileName = signal("");
  rows = signal<Row[]>([]);
  left = signal<Left[]>([]);
  query = "";
  shown = PAGE;
  // Only for tables
  table = signal<Table | null>(null);
  map: Mapping = { name: -1, last: -1, date: -1, month: -1, relation: -1, zone: -1 };
  mapping = false;
  order: Order | "" = "dmy";
  /** A date that can be read both ways, as long as nothing in the file decides it. */
  example = "";
  columns: { id: Column; title: string; none: string }[] = [
    { id: "name", title: "Name oder Vorname", none: "Bitte wählen" },
    { id: "last", title: "Nachname", none: "Keine eigene Spalte" },
    { id: "date", title: "Geburtstag", none: "Bitte wählen" },
    { id: "month", title: "Monat", none: "Keine eigene Spalte" },
    { id: "relation", title: "Beziehung", none: "Nicht übernehmen" },
    { id: "zone", title: "Zeitzone", none: "Nicht übernehmen" },
  ];
  private title = viewChild<ElementRef<HTMLElement>>("title");
  private result = viewChild<ElementRef<HTMLElement>>("result");

  ngOnInit() {
    this.app.unsaved = () => this.rows().some((r) => r.chosen);
  }
  ngAfterViewInit() {
    this.title()?.nativeElement.focus({ preventScroll: true });
  }
  ngOnDestroy() {
    this.app.unsaved = () => false;
  }
  close() {
    if (!this.busy() && this.app.leaving()) this.app.leaveImport();
  }

  async open(input: HTMLInputElement) {
    const file = input.files?.[0];
    // The same file can be chosen again after it was corrected.
    input.value = "";
    if (!file || this.busy()) return;
    if (this.app.unsaved() && !confirm("Auswahl verwerfen und eine andere Datei öffnen?")) return;
    this.app.dismissToast();
    this.reset();
    this.fileName.set(file.name);
    this.busy.set("reading");
    try {
      const reading = read(new Uint8Array(await file.arrayBuffer()), this.app.zone);
      if (reading.kind === "csv") {
        this.map = guess(reading.table);
        this.table.set(reading.table);
        this.mapped();
        this.mapping = !this.ready() || !this.rows().length;
      } else this.show(reading.people);
    } catch (e) {
      this.reset();
      this.problem.set(e instanceof FileProblem ? e.message : "Die Datei ließ sich nicht lesen. Lege sie auf diesem Gerät ab und versuche es erneut.");
    } finally {
      this.busy.set("");
    }
    setTimeout(() => this.result()?.nativeElement.focus());
  }
  private reset() {
    this.problem.set("");
    this.table.set(null);
    this.example = "";
    this.order = "dmy";
    this.fileName.set("");
    this.show({ found: [], left: [] });
  }
  private show({ found, left }: People) {
    // Nobody is ticked in advance: only who someone picks gets into the account.
    this.rows.set(found.map((p, id) => ({ ...p, zone: this.zoneOf(p), id, chosen: false })));
    this.left.set(left);
    this.query = "";
    this.shown = PAGE;
  }
  private zoneOf(p: Found) {
    try {
      // Throws for a zone nobody knows. Then the one of this device counts, as shown.
      if (p.zone && new Intl.DateTimeFormat("de", { timeZone: p.zone })) return p.zone;
    } catch {}
    return this.app.zone;
  }

  // Tables: which column is what, and how to read 03/04
  ready() {
    return this.map.name >= 0 && this.map.date >= 0;
  }
  sample(column: number) {
    return this.table()?.rows.find((r) => r[column])?.[column]?.slice(0, 40) ?? "";
  }
  mappingSummary() {
    const heads = this.table()!.head;
    const name = [this.map.name, this.map.last].filter((i) => i >= 0).map((i) => heads[i]).join(" und ");
    const date = [this.map.date, this.map.month].filter((i) => i >= 0).map((i) => heads[i]).join(" und ");
    return "Name: " + (name || "fehlt") + ", Geburtstag: " + (date || "fehlt");
  }
  /** Columns changed: the dates may be others now, so ask again about their order. */
  mapped() {
    const guessed = orderOf(datesOf(this.table()!, this.map));
    this.example = guessed.sure ? "" : guessed.example;
    this.order = guessed.sure ? guessed.order : "";
    this.reread();
  }
  reread() {
    this.show(this.ready() && this.order ? fromTable(this.table()!, this.map, this.order) : { found: [], left: [] });
  }
  /** "03/04/1990" as a day, in one of the two ways. */
  either(order: Order) {
    const [a, b] = this.example.split(/[/-]/).map(Number) as [number, number];
    return order === "dmy" ? a + ". " + monthNames[b - 1] : b + ". " + monthNames[a - 1];
  }

  /**
   * The rows as they stand now: who is new, who needs a look, and who is in
   * the list already. The server checks again when saving.
   */
  view() {
    const key = (p: Pick<Person, "name" | "day" | "month">) => [tidy(p.name), p.day, p.month].join("|");
    const people = this.app.state()?.people ?? [];
    const known = new Set(people.map(key));
    const saved = new Map(people.map((p) => [tidy(p.name), p]));
    const names = new Map<string, number>();
    for (const r of this.rows()) names.set(tidy(r.name), (names.get(tidy(r.name)) ?? 0) + 1);
    const open: { row: Row; doubt: Doubt; saved?: Person }[] = [];
    const there: Row[] = [];
    for (const row of this.rows()) {
      if (known.has(key(row))) {
        row.chosen = false;
        there.push(row);
        continue;
      }
      const twin = saved.get(tidy(row.name));
      open.push({ row, saved: twin, doubt: row.unsure ? "unsure" : twin ? "saved" : names.get(tidy(row.name))! > 1 ? "twice" : "" });
    }
    const wanted = tidy(this.query);
    const matching = wanted ? open.filter(({ row }) => tidy(row.name).includes(wanted)) : open;
    const clear = matching.filter((o) => !o.doubt);
    return {
      open, there, matching, clear,
      chosen: open.filter(({ row }) => row.chosen).length,
      nameless: open.some(({ row }) => row.chosen && !row.name.trim()),
      all: clear.length > 0 && clear.every(({ row }) => row.chosen),
    };
  }
  /** Ticks everyone without a doubt. The others are decided one by one. */
  chooseAll(chosen: boolean) {
    for (const { row } of this.view().clear) row.chosen = chosen;
  }
  chooseNone() {
    for (const row of this.rows()) row.chosen = false;
  }

  async save() {
    const { open, chosen, nameless } = this.view();
    if (this.busy() || !chosen || nameless) return;
    this.app.dismissToast();
    this.problem.set("");
    this.busy.set("saving");
    const people = open.filter(({ row }) => row.chosen).map(({ row }) => ({
      name: row.name.trim(),
      day: row.day,
      month: row.month,
      zone: row.zone,
      ...(row.relation ? { relation: row.relation, relationLabel: row.relationLabel ?? "" } : {}),
      ...(row.language ? { language: row.language } : {}),
      ...(row.formal ? { formal: true } : {}),
    }));
    let created = 0, known = 0, sent = 0;
    try {
      for (const part of portions(people)) {
        const answer = await this.app.api("people/import", { people: part });
        created += answer.created;
        known += answer.known;
        sent += part.length;
      }
    } catch (e) {
      // Whoever is saved shows up under "already there", so trying again is safe.
      await this.app.loadState();
      this.problem.set(
        (sent ? (created === 1 ? "1 Person ist" : created + " Personen sind") + " gespeichert, der Rest noch nicht. " : "Es ist nichts gespeichert. ") +
          (e as Error).message,
      );
      this.busy.set("");
      return;
    }
    await this.app.loadState();
    this.busy.set("");
    this.app.unsaved = () => false;
    this.app.leaveImport(0);
    this.app.info.set(
      (created === 1 ? "1 Person ist eingetragen." : created + " Personen sind eingetragen.") +
        (known ? " " + known + " standen schon in deiner Liste." : ""),
    );
  }
}

/** As many people per request as fit. */
function portions<T>(people: T[]) {
  const parts: T[][] = [];
  let size = 0;
  for (const p of people) {
    const bytes = new TextEncoder().encode(JSON.stringify(p)).length + 1;
    if (!parts.length || size + bytes > BYTES || parts.at(-1)!.length >= BATCH) {
      parts.push([]);
      size = 0;
    }
    parts.at(-1)!.push(p);
    size += bytes;
  }
  return parts;
}
