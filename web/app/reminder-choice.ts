import { Component, Input } from "@angular/core";
import { FormsModule } from "@angular/forms";

/** On the day itself: at the hour of the device, at an hour of its own, or not at all. */
export type Remind = "usual" | "never" | number;
export type Choice = { remind?: Remind; early?: number };

/** "18:00 Uhr am Geburtstag, 7 Tage vorher": what is chosen, for the folded part and the reminders page. */
export function choiceText({ remind = "usual", early = 0 }: Choice, day: string) {
  const before = early ? early + " Tage vorher" : "";
  if (remind === "never") return before ? "Nur " + before : "Keine Erinnerung";
  return (before ? before + " und " + day : day[0].toUpperCase() + day.slice(1)) + (remind === "usual" ? "" : " um " + remind + ":00 Uhr");
}
export function differs({ remind = "usual", early = 0 }: Choice) {
  return remind !== "usual" || early > 0;
}

/** Both choices about one birthday or occasion. The usual setting is on the reminders page. */
@Component({
  selector: "pc-reminder-choice",
  imports: [FormsModule],
  template: `
    <label
      >{{ dayLabel }}<select name="remind" aria-describedby="remind-hint" [(ngModel)]="p.remind">
        <option ngValue="usual">Zur üblichen Uhrzeit erinnern</option>
        @for (h of hours; track h) {
          <option [ngValue]="h">Um {{ h }}:00 Uhr erinnern</option>
        }
        <option ngValue="never">Nicht erinnern</option>
      </select></label
    >
    <p class="field-hint" id="remind-hint">
      Die übliche Uhrzeit stellst du unter „Erinnerungen“ ein. Was du hier wählst, gilt auf allen deinen Geräten.
    </p>
    <label
      >Vorher erinnern<select name="early" aria-describedby="early-hint" [(ngModel)]="p.early">
        <option [ngValue]="0">Nein</option>
        @for (days of earlyDays; track days) {
          <option [ngValue]="days">{{ days }} Tage vorher</option>
        }
      </select></label
    >
    <p class="field-hint" id="early-hint">Eine zusätzliche Erinnerung, zum Beispiel, um ein Geschenk zu besorgen.</p>
  `,
})
export class ReminderChoice {
  @Input({ required: true }) p!: Choice;
  @Input({ required: true }) dayLabel!: string;
  hours = Array.from({ length: 24 }, (_, i) => i);
  earlyDays = [3, 7, 14]; // as in api/cards/early.py
}
