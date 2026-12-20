import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";
import { designName } from "./designs";
import { calendarCells, monthNames, weekdays } from "./dates";
import type { Person } from "./types";

/** Overview and calendar tabs: the people list, and the month grid above it. */
@Component({
  selector: "pc-overview",
  imports: [FormsModule],
  templateUrl: "overview.html",
})
export class Overview {
  app = inject(APP);
  designName = designName;
  monthNames = monthNames;
  weekdays = weekdays;

  birthdaysToday() {
    const app = this.app;
    return app.state()?.people.filter((p) => app.active(p)).length || 0;
  }
  today() {
    return new Date(this.app.now()).toLocaleDateString("de-DE", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
  }
  list() {
    const app = this.app;
    const query = app.query.toLocaleLowerCase().trim();
    const people = app
      .state()!
      .people.filter((p) => p.name.toLocaleLowerCase().includes(query));
    return app.tab
      ? people
          .filter((p) => query || p.month === app.calMonth + 1)
          .sort((a, b) => a.month - b.month || a.day - b.day)
      : people.sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!));
  }

  // Calendar month view.
  calendarTitle() {
    return monthNames[this.app.calMonth] + " " + this.app.calYear;
  }
  calendarCells() {
    const app = this.app;
    return calendarCells(
      app.calYear,
      app.calMonth,
      app.now(),
      app.state()?.people ?? [],
    );
  }
  shiftMonth(step: number) {
    const app = this.app;
    app.resetShown();
    const d = new Date(app.calYear, app.calMonth + step, 1);
    app.calYear = d.getFullYear();
    app.calMonth = d.getMonth();
  }
  thisMonth() {
    const app = this.app;
    app.resetShown();
    const d = new Date(app.now());
    app.calYear = d.getFullYear();
    app.calMonth = d.getMonth();
  }
  isThisMonth() {
    const d = new Date(this.app.now());
    return (
      d.getFullYear() === this.app.calYear && d.getMonth() === this.app.calMonth
    );
  }
  dayLabel(day: number, people: Person[]) {
    return (
      day +
      ". " +
      monthNames[this.app.calMonth] +
      ": " +
      people.map((p) => p.name).join(", ")
    );
  }

  // Lists show 8 people at a time; "Weitere anzeigen" adds the next 8.
  showMore(rows: Person[]) {
    const app = this.app;
    const first = rows[app.shown];
    app.shown += app.pageSize;
    // Keyboard and screen reader users continue at the first new row.
    if (first)
      setTimeout(() =>
        document
          .querySelector<HTMLElement>("#p" + first.id + " button")
          ?.focus(),
      );
  }
  jumpTo(p: Person) {
    const app = this.app;
    const index = this.list().findIndex((q) => q.id === p.id);
    if (index >= app.shown)
      app.shown = Math.ceil((index + 1) / app.pageSize) * app.pageSize;
    setTimeout(() =>
      document
        .getElementById("p" + p.id)
        ?.scrollIntoView({ behavior: "smooth", block: "center" }),
    );
  }
}
