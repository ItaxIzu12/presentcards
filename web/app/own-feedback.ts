import { Component, inject, signal, type OnInit } from "@angular/core";
import { APP } from "./app-ref";
import { kindTitle, sentOn, type Message } from "./feedback";

/** What this account has sent to the operator, in "Mein Konto". */
@Component({ selector: "pc-own-feedback", templateUrl: "own-feedback.html" })
export class OwnFeedback implements OnInit {
  app = inject(APP);
  title = kindTitle;
  sentOn = sentOn;
  busy = signal(false);
  error = signal("");

  ngOnInit() {
    void this.run("feedback");
  }
  remove(m: Message) {
    if (confirm("Diese Rückmeldung löschen? Sie verschwindet auch beim Betreiber."))
      void this.run("feedback/delete", { id: m.id });
  }
  async run(op: string, data?: unknown) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      this.app.messages.set((await this.app.api(op, data)).feedback);
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
