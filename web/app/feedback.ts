import { Component, ElementRef, inject, Input, signal, viewChild, type AfterViewInit, type OnInit } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { APP } from "./app-ref";

export type FeedbackKind = "idea" | "problem" | "other";
export type Message = {
  id: number;
  kind: FeedbackKind;
  text: string;
  details: string;
  created: string;
  done: string | null;
  user?: string; // only for administrators
};
export const feedbackKinds: { id: FeedbackKind; title: string }[] = [
  { id: "idea", title: "Idee oder Wunsch" },
  { id: "problem", title: "Etwas funktioniert nicht" },
  { id: "other", title: "Etwas anderes" },
];
export const kindTitle = (id: FeedbackKind) => feedbackKinds.find((k) => k.id === id)?.title ?? id;
export const sentOn = (time: string) => new Date(time).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric" });

/** A message to the operator. Nothing leaves the device before "Senden". */
@Component({ selector: "pc-feedback", imports: [FormsModule], templateUrl: "feedback.html" })
export class Feedback implements OnInit, AfterViewInit {
  app = inject(APP);
  /** The request that failed, if the form was opened from an error message. */
  @Input() trouble = "";
  kinds = feedbackKinds;
  kind: FeedbackKind = "idea";
  text = "";
  /** Never ticked in advance. */
  withDetails = false;
  details = "";
  busy = signal(false);
  error = signal("");
  private dialog = viewChild.required<ElementRef<HTMLDialogElement>>("dialog");

  ngOnInit() {
    if (this.trouble) this.kind = "problem";
    this.details = [
      "Bereich: " + this.place(),
      ...(this.trouble ? ["Fehler: " + this.trouble] : []),
      `Fenster: ${innerWidth} × ${innerHeight}`,
      "Als App geöffnet: " + (matchMedia("(display-mode: standalone)").matches ? "ja" : "nein"),
      "Browser: " + navigator.userAgent,
    ].join("\n").slice(0, 500);
  }
  ngAfterViewInit() {
    this.dialog().nativeElement.showModal();
  }
  private place() {
    const { app } = this;
    if (app.importing()) return "Personen importieren";
    if (app.edit) return "Person bearbeiten";
    if (app.occasionDraft()) return "Anlass bearbeiten";
    if (app.tab === 4) return "Mein Konto";
    if (app.tab === 6) return "Meine Feiertage & Traditionen";
    return app.places.find((p) => p.tab === app.tab)?.title ?? "Konten";
  }
  close() {
    if (!this.busy()) this.dialog().nativeElement.close();
  }
  backdropClose(event: MouseEvent) {
    if (event.target === event.currentTarget) this.close();
  }
  async send() {
    if (this.busy() || !this.text.trim()) return;
    this.busy.set(true);
    this.error.set("");
    try {
      const answer = await this.app.api("feedback/send", {
        kind: this.kind,
        text: this.text.trim(),
        ...(this.withDetails ? { details: this.details } : {}),
      });
      this.app.messages.set(answer.feedback);
      this.busy.set(false);
      this.close();
      this.app.dismissToast();
      this.app.infoTitle.set("Danke");
      this.app.info.set("Deine Rückmeldung ist angekommen. Du findest sie unter „Mein Konto“.");
    } catch (e) {
      // The text stays in the form.
      this.error.set((e as Error).message);
      this.busy.set(false);
    }
  }
}
