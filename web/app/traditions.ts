import { Component, inject, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { categories, isHoliday, kinds, type Kind } from "./occasion-cards";

/**
 * Which holidays Sealday offers. Chosen by hand and never guessed. It only
 * sorts what is on offer: nothing is created, and cards that exist stay.
 */
@Component({
  selector: "pc-traditions",
  imports: [FormsModule],
  templateUrl: "traditions.html",
})
export class Traditions {
  app = inject(APP);
  query = signal("");
  busy = signal("");
  /** Categories with the holidays that match the search. */
  groups() {
    const wanted = this.query().trim().toLocaleLowerCase("de-DE");
    return categories
      .map((c) => ({
        ...c,
        kinds: kinds.filter(
          (k) =>
            k.category === c.id && isHoliday(k.id) && !k.retired &&
            (k.title + " " + c.title).toLocaleLowerCase("de-DE").includes(wanted),
        ),
      }))
      .filter((c) => c.kinds.length);
  }
  on(kind: Kind) {
    return !this.app.state()?.hiddenHolidays?.includes(kind.id);
  }
  /** "14. Februar 2027", from the server. Father's Day has one for each country. */
  when(kind: Kind) {
    const dates = this.app.state()?.holidays?.filter((h) => h.kind === kind.id) ?? [];
    if (dates.length > 1) return "Je nach Land im Mai oder Juni";
    return dates[0]
      ? new Date(dates[0].date + "T12:00:00Z").toLocaleDateString("de-DE", { dateStyle: "long", timeZone: "UTC" })
      : "Für das nächste Jahr ist noch kein geprüftes Datum hinterlegt";
  }
  cards(kind: Kind) {
    const state = this.app.state();
    return [...(state?.occasions ?? []), ...(state?.people ?? []).flatMap((p) => p.occasions ?? [])]
      .filter((o) => o.kind === kind.id).length;
  }
  async choose(kind: Kind, on: boolean) {
    if (this.busy()) return;
    this.busy.set(kind.id);
    await this.app.request("traditions", { kind: kind.id, on });
    this.busy.set("");
  }
}
