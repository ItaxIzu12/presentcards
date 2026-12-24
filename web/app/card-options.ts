import { Component, ElementRef, HostListener, Input, inject, output, signal, viewChild } from "@angular/core";

/** Rare and lasting actions on a card, away from the ones used every day. */
@Component({ selector: "pc-card-options", templateUrl: "card-options.html" })
export class CardOptions {
  @Input() renewable = true;
  @Input() deleteText = "Person und Karte";
  renew = output<void>();
  remove = output<void>();
  open = signal(false);
  private host = inject<ElementRef<HTMLElement>>(ElementRef);
  private button = viewChild<ElementRef<HTMLElement>>("button");

  @HostListener("document:click", ["$event"])
  outside(event: Event) {
    if (!this.host.nativeElement.contains(event.target as Node)) this.open.set(false);
  }
  /**
   * Escape closes the menu first and leaves the card open. Listens on the
   * document, because Safari does not focus a button that was clicked.
   */
  @HostListener("document:keydown.escape", ["$event"])
  escape(event: Event) {
    if (!this.open()) return;
    event.preventDefault();
    this.open.set(false);
    this.button()?.nativeElement.focus();
  }
  pick(action: "renew" | "remove") {
    this.open.set(false);
    this.button()?.nativeElement.focus();
    this[action].emit();
  }
}
