import { Component, Input, OnInit, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { daysIn, monthNames } from "./dates";
import { occasionKinds, occasionTitle } from "./occasion-names";
import type { Occasion } from "./types";

type Draft = Pick<Occasion, "kind" | "label" | "day" | "month"> & { id?: number };

/**
 * The yearly occasions of one saved person, inside the editor. Each one is
 * saved on its own, so unsaved changes to the card stay as they are.
 */
@Component({
  selector: "pc-occasions",
  imports: [FormsModule],
  templateUrl: "occasions.html",
})
export class Occasions implements OnInit {
  app = inject(APP);
  @Input({ required: true }) person!: number;
  kinds = occasionKinds;
  title = occasionTitle;
  monthNames = monthNames;
  daysIn = daysIn;
  limit = 10; // as in api/cards/occasions.py
  draft = signal<Draft | null>(null);
  busy = signal(false);

  ngOnInit() {
    const wanted = this.list().find((o) => o.id === this.app.editOccasion);
    this.app.editOccasion = 0;
    if (wanted) this.open(wanted);
  }
  list() {
    return this.app.state()?.people.find((p) => p.id === this.person)?.occasions ?? [];
  }
  open(o?: Occasion) {
    this.draft.set(
      o
        ? { id: o.id, kind: o.kind, label: o.label, day: o.day, month: o.month }
        : { kind: "wedding", label: "", day: 1, month: 1 },
    );
    this.focus("occasion-kind");
  }
  close() {
    this.draft.set(null);
    this.focus("occasion-add");
  }
  pickMonth(d: Draft, month: number) {
    d.month = month;
    d.day = Math.min(d.day, daysIn(month).length);
  }
  ready(d: Draft) {
    return d.kind !== "custom" || !!d.label.trim();
  }
  async save(d: Draft) {
    if (this.busy() || !this.ready(d)) return;
    const label = d.kind === "custom" ? d.label : "";
    if (await this.send("save", { ...d, label, person: this.person }))
      this.done("Anlass gespeichert.");
  }
  async remove(o: Occasion) {
    if (this.busy() || !confirm(`„${occasionTitle(o)}“ löschen?`)) return;
    if (await this.send("delete", { id: o.id })) this.done("Anlass gelöscht.");
  }
  private async send(operation: string, data: unknown) {
    this.busy.set(true);
    const ok = await this.app.request("occasions/" + operation, data);
    this.busy.set(false);
    return ok;
  }
  private done(text: string) {
    this.close();
    this.app.info.set(text);
  }
  private focus(id: string) {
    setTimeout(() => {
      const target = document.getElementById(id);
      // At the limit there is no button to return to.
      (target ?? document.getElementById("occasions-title"))?.focus();
    });
  }
}
