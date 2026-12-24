import type { Sender } from "./types";

export const SENDERS = 6; // as in api/cards/senders.py
export const styles: { id: Sender["style"]; title: string }[] = [
  { id: "vibes", title: "Festlich" },
  { id: "caveat", title: "Locker" },
  { id: "sacramento", title: "Feiner Füller" },
  { id: "drawn", title: "Selbst zeichnen" },
];

/** Editors work on a copy, so nothing changes on a card before it is saved. */
export const copySenders = (senders?: Sender[]) => (senders ?? []).map((s) => ({ ...s }));

/** A drawing needs a name: it is what a screen reader says instead. */
export const nameMissing = (s: Sender) => s.style === "drawn" && !!s.drawing && !s.name.trim();
export const sendersReady = (senders?: Sender[]) => !senders?.some(nameMissing);

/** What is saved: no empty rows, and handwriting where nothing was drawn. */
export function finished(senders?: Sender[]): Sender[] {
  return copySenders(senders)
    .filter((s) => s.name.trim())
    .map((s) =>
      s.style === "drawn" && s.drawing
        ? s
        : { name: s.name, style: s.style === "drawn" ? "vibes" : s.style, drawing: "" },
    );
}
