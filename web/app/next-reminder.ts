import { Component } from "@angular/core";
import { Reminders } from "./reminders";

/**
 * One line in the overview: when this device gets its next reminder. The same
 * answer from the server as in the reminders tab, so both always agree.
 */
@Component({
  selector: "pc-next-reminder",
  template: `
    @if (pushState() === "on") {
      @if (nextReminder(); as next) {
        <p class="reminder-line">
          <i class="bell"></i>
          <span>Nächste Erinnerung auf diesem Gerät: {{ next.here }}. {{ next.about }}{{ senderDown() ? " Der Versand steht gerade still." : "" }}</span>
          <button type="button" class="text-link" (click)="app.switchTab(2)">Ansehen</button>
        </p>
      }
    } @else if ((pushState() === "off" || pushState() === "denied") && lost()) {
      <p class="reminder-line">
        <i class="bell-off"></i>
        <span>Erinnerungen sind auf diesem Gerät nicht mehr aktiv.</span>
        <button type="button" class="text-link" (click)="app.switchTab(2)">Prüfen</button>
      </p>
    }
  `,
})
export class NextReminderLine extends Reminders {
  /** This account did get reminders here, so silence would be a surprise. */
  lost() {
    return localStorage.getItem("push") === this.app.state()?.user;
  }
}
