import type { Occasion } from "./types";

export const occasionKinds = [
  { id: "wedding", title: "Hochzeitstag" },
  { id: "nameday", title: "Namenstag" },
  { id: "custom", title: "Eigener Anlass" },
] as const;

/** "Hochzeitstag", or the label of an occasion the account named itself. */
export function occasionTitle(o: Occasion) {
  return o.label || (occasionKinds.find((k) => k.id === o.kind)?.title ?? "Anlass");
}

/** The notification with a name, worded like occasionText() in sw.js. */
export function occasionNotice(name: string, o: Occasion) {
  return o.kind === "custom"
    ? "Heute bei " + name + ": " + o.label
    : "Heute ist der " + occasionTitle(o) + " von " + name + ".";
}
