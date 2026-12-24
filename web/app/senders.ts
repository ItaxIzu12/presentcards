import { Component, ElementRef, Input, inject, output } from "@angular/core";
import { otherScript } from "./dates";
import { InkPad } from "./ink-pad";
import { SENDERS, nameMissing, styles } from "./signers";
import type { Language } from "./occasion-cards";
import type { Sender } from "./types";

/** Who signs the card: names in handwriting or drawn signatures. */
@Component({
  selector: "pc-senders",
  imports: [InkPad],
  templateUrl: "senders.html",
})
export class Senders {
  @Input({ required: true }) list!: Sender[];
  @Input() language: Language = "de";
  /** Someone was added, renamed or removed. The list itself is changed in place. */
  namesChange = output<void>();
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  styles = styles;
  limit = SENDERS;
  nameMissing = nameMissing;
  otherScript = otherScript;

  private focus(selector: string) {
    setTimeout(() => this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus());
  }
  add() {
    if (this.list.length >= SENDERS) return;
    this.list.push({ name: "", style: this.list.at(-1)?.style ?? "vibes", drawing: "" });
    this.focus(`#sender-${this.list.length - 1}`);
  }
  remove(i: number) {
    if (this.list[i].drawing && !confirm("Diese gezeichnete Unterschrift entfernen?")) return;
    this.list.splice(i, 1);
    this.namesChange.emit();
    this.focus(".sender-add");
  }
  which(i: number) {
    return this.list[i].name.trim() || "Absender " + (i + 1);
  }
}
