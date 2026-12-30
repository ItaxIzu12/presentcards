import type { Language, OccasionKind, Voice } from "./occasion-cards";
import type { RelationKind } from "./relations";
import type { Remind } from "./reminder-choice";

export type Rotation = "fixed" | "luxury" | "all" | "luxury2" | "all2" | "all3";
/** One signature on a card. A drawn one is stored as lines, see ink.ts. */
export type Sender = {
  name: string;
  style: "vibes" | "caveat" | "sacramento" | "drawn";
  drawing: string; // only for "drawn"
};
/** What is printed on a card. A card without a kind is a birthday card. */
export type Card = Voice & {
  name: string;
  theme: string;
  headline?: string;
  message: string;
  closing?: string;
  signature?: string; // all names as plain text, for older versions
  senders?: Sender[];
  kind?: OccasionKind;
  language?: Language;
  animal?: string; // of the Chinese year, only for that holiday
  expires?: string;
};
/** An occasion besides the birthday, with a card of its own. */
export type Occasion = Required<Omit<Card, "name" | "animal">> & Pick<Card, "animal"> & {
  id: number;
  label: string; // custom and milestone; private, never on the card
  recipient: string; // name on the card, empty as long as it is the person's
  zone?: string; // only without a person, whose zone counts otherwise
  region: "" | "de" | "at" | "ch"; // only for Father's Day
  day: number;
  month: number;
  year: number; // of the current or next card
  once: boolean; // happens in that year only
  rule?: string; // "3-sat" or "easter+1" in place of a fixed day, see RULE in calendar.py
  every?: number; // years from one to the next
  past: boolean; // happened once and its card has closed
  early: number; // days before it for an extra reminder, 0 for none; never for a holiday
  remind: Remind; // on the day itself, likewise
  on?: string; // the day itself, "2027-02-06"; the card may open on its eve
  start: string;
  link: string;
};
export type Person = {
  occasions?: Occasion[];
  relation?: RelationKind | ""; // private, never on the card
  relationLabel?: string; // only for "custom"
  language?: Language; // of the birthday card, and the first choice for new occasion cards
  formal?: boolean; // "Sie", likewise
  plural?: boolean; // twins or a couple: "ihr"
  we?: boolean; // several senders: "wir"
  early?: number; // days before the birthday for an extra reminder, 0 for none
  remind?: Remind; // on the day itself
  rotation?: Rotation;
  occurrenceYear?: number;
  shared?: number[]; // years in which this card was shared; absent years mean nothing
  id?: number;
  name: string;
  day: number;
  month: number;
  zone: string;
  theme: string;
  headline?: string;
  message: string;
  signature?: string;
  senders?: Sender[];
  start?: string;
  expires?: string;
  link?: string;
  // Only while the card is valid: the best reminder outcome on any device.
  // "delivered" means a push service accepted it, not that it was seen.
  reminder?: { status: "delivered" | "pending" | "retry" | "failed" | "expired"; at: string | null };
};
/** One of this device's reminders for a birthday or occasion today. */
export type TodayReminder = {
  person: number | null; // none for an occasion with a recipient of its own
  occasion?: number;
  holiday?: string; // "christmas": one reminder for all cards, "occasion" is the first of them
  cards?: number;
  kind: "local" | "recipient" | "holiday";
  status: "planned" | "due" | "skipped" | "passed" | "scheduled" | "sending" | "retry" | "delivered" | "failed" | "expired";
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
  person: number | null; // none for an occasion with a recipient of its own
  occasion?: number;
  holiday?: string;
  cards?: number;
  early?: number;
  date?: string; // the birthday or occasion, only with "early"
  kind: "local" | "recipient" | "holiday" | "early";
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
  occasions?: Occasion[]; // for recipients without a person
  holidays?: { kind: OccasionKind; region: string; date: string; animal?: string }[]; // the next day of each
  hiddenHolidays?: OccasionKind[]; // switched off by hand, see traditions.ts
  features?: string[]; // opened for this account by an administrator, see features.py
  publicCardOrigin?: string;
};
