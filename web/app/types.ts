export type Rotation = "fixed" | "luxury" | "all" | "luxury2" | "all2";
/** A yearly occasion besides the birthday. Private: no card, no link. */
export type Occasion = {
  id: number;
  kind: "wedding" | "nameday" | "custom";
  label: string; // only for custom
  day: number;
  month: number;
  year: number;
  start: string;
  expires: string;
};
export type Person = {
  occasions?: Occasion[];
  early?: number; // days before the birthday for an extra reminder, 0 for none
  rotation?: Rotation;
  occurrenceYear?: number;
  id?: number;
  name: string;
  day: number;
  month: number;
  zone: string;
  theme: string;
  headline?: string;
  message: string;
  start?: string;
  expires?: string;
  link?: string;
  // Only while the card is valid: the best reminder outcome on any device.
  // "delivered" means a push service accepted it, not that it was seen.
  reminder?: { status: "delivered" | "pending" | "retry" | "failed" | "expired"; at: string | null };
};
/** One of this device's reminders for a birthday or occasion today. */
export type TodayReminder = {
  person: number;
  occasion?: number;
  kind: "local" | "recipient";
  status: "planned" | "due" | "skipped" | "scheduled" | "sending" | "retry" | "delivered" | "failed" | "expired";
  dueAt: string;
  expires: string;
  deliveredAt: string | null;
  receivedAt: string | null;
  retryAt: string | null;
  attempts: number;
  error: string;
};
/** The next reminder this device will get, as the server plans it. */
export type NextReminder = {
  person: number;
  occasion?: number;
  early?: number;
  date?: string; // the birthday, only with "early"
  kind: "local" | "recipient" | "early";
  at: string;
};
export type State = {
  // Only after "sync": whether the server still knows this device's push subscription.
  pushActive?: boolean;
  csrf: string;
  user: string;
  isAdmin: boolean;
  canViewStats: boolean;
  key: string;
  people: Person[];
  publicCardOrigin?: string;
};
