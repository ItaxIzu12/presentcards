import { Component, inject, signal, type OnInit } from "@angular/core";
import { APP } from "./app-ref";
import { kindTitle, sentOn, type Message } from "./feedback";

/** Everything users have sent, for administrators. Open messages first. */
@Component({ selector: "pc-feedback-inbox", templateUrl: "feedback-inbox.html" })
export class FeedbackInbox implements OnInit {
  app = inject(APP);
  title = kindTitle;
  sentOn = sentOn;
  all = signal<Message[] | null>(null);
  busy = signal(false);
  error = signal("");

  ngOnInit() {
    void this.run("admin/feedback");
  }
  open() {
    return this.all()?.filter((m) => !m.done).length ?? 0;
  }
  async run(op: string, data?: unknown) {
    if (this.busy()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      this.all.set((await this.app.api(op, data)).feedback);
    } catch (e) {
      this.error.set((e as Error).message);
    } finally {
      this.busy.set(false);
    }
  }
}
