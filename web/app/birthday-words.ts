import type { Language } from "./occasion-cards";

// What a birthday card says where the sender wrote nothing, and what stands on
// its envelope. The recipients' page loads this file, so it stays small. The
// templates are in wishes.ts.
const words = {
  de: {
    envelope: "Eine Geburtstagskarte für",
    headline: "Alles Liebe zum Geburtstag",
    message:
      "Ich denke heute an dich und wünsche dir einen wunderschönen Tag. Für dein neues Lebensjahr Gesundheit, Glück und ganz viel Freude.",
    closing: "Von Herzen",
  },
  formal: {
    envelope: "Eine Geburtstagskarte für",
    headline: "Herzlichen Glückwunsch zum Geburtstag",
    message:
      "Ich wünsche Ihnen einen schönen Tag und für das neue Lebensjahr Gesundheit, Glück und viel Freude.",
    closing: "Mit herzlichen Grüßen",
  },
  en: {
    envelope: "A birthday card for",
    headline: "Happy birthday",
    message:
      "I'm thinking of you today and hope you have a lovely day. Here's to a happy and healthy year ahead.",
    closing: "With love",
  },
};
/** English has one "you", so the form of address only matters in German. */
export function birthdayWords(language: Language = "de", formal = false) {
  return language === "en" ? words.en : formal ? words.formal : words.de;
}
