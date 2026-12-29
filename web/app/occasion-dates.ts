import { Component, Input, OnChanges, OnDestroy, inject, signal } from "@angular/core";
import { APP } from "./app-ref";

type Found = {
  dates: { on: string; opens: string; closes: string }[];
  devices: number;
  reminders: { at: string; early: boolean }[];
};

const day = (on: string, options: Intl.DateTimeFormatOptions) =>
  new Date(on + "T12:00:00Z").toLocaleDateString("de-DE", { ...options, timeZone: "UTC" });
/** The server writes times in the recipient's zone, so its digits are the time there. */
const there = (time: string) => day(time.slice(0, 10), { day: "numeric", month: "long" }) + ", " + time.slice(11, 16) + "\u00a0Uhr";

/**
 * When the day is, when its card opens and closes, and when this account is
 * reminded: four different things. The server works all of them out.
 */
@Component({
  selector: "pc-occasion-dates",
  templateUrl: "occasion-dates.html",
})
export class OccasionDates implements OnChanges, OnDestroy {
  private app = inject(APP);
  /** What to ask, as JSON, or nothing while the form is incomplete. */
  @Input({ required: true }) query!: string;
  found = signal<Found | null>(null);
  error = signal("");
  private timer?: ReturnType<typeof setTimeout>;
  private asked = 0;

  ngOnChanges() {
    clearTimeout(this.timer);
    this.asked++;
    this.error.set("");
    if (!this.query) return this.found.set(null);
    this.timer = setTimeout(() => this.load(), this.found() ? 250 : 0);
  }
  ngOnDestroy() {
    clearTimeout(this.timer);
    this.asked++;
  }
  async load() {
    const mine = ++this.asked;
    this.error.set("");
    try {
      const found = (await this.app.api("occasions/dates", JSON.parse(this.query))) as Found;
      // Something else was chosen in the meantime.
      if (mine === this.asked) this.found.set(found);
    } catch (e) {
      if (mine !== this.asked) return;
      this.found.set(null);
      this.error.set((e as Error).message);
    }
  }
  full(on: string) {
    return day(on, { dateStyle: "full" });
  }
  later(f: Found) {
    return f.dates.slice(1).map((d) => day(d.on, { dateStyle: "long" })).join(", ");
  }
  open(d: Found["dates"][number]) {
    return there(d.opens) + " bis " + there(d.closes);
  }
  reminders(f: Found) {
    return f.reminders
      .map((r) => new Date(r.at).toLocaleString("de-DE", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }) + "\u00a0Uhr")
      .filter((text, i, all) => all.indexOf(text) === i)
      .join(", ");
  }
}
