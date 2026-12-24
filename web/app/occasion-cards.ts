import type { Fall } from "./effects";

// What occasion cards look and sound like without the text library. The
// recipients' page loads this file, so it stays small and imports nothing.
// Kinds and designs are the same as in api/cards/occasions.py, compared by
// scripts/check_designs.py.

export type Language = "de" | "en";
export type OccasionKind =
  | "holyeve"
  | "christmas"
  | "silvester"
  | "newyear"
  | "marriage"
  | "wedding"
  | "anniversary"
  | "mothersday"
  | "fathersday"
  | "milestone"
  | "nameday"
  | "custom";

type Wording = {
  /** Above the name, on the sealed envelope. */
  envelope: string;
  headline: string;
  message: string;
  closing: string;
};
export type Kind = {
  id: OccasionKind;
  title: string;
  /** For "Heute ist …", where the full title would not fit. */
  short?: string;
  /** Kept for cards that exist. Not offered for new ones. */
  retired?: boolean;
  category: "holidays" | "couples" | "personal";
  /** How it gets its date; "movable" is worked out by the server. */
  dates: "fixed" | "movable" | "yearly" | "once" | "either";
  designs: string[];
  /** Used while the card has no text of its own: one person writes to one person. */
  wording: Record<Language, Wording>;
  /** What is different in the other forms. Written out for each, never derived. */
  forms: Partial<Record<Language, Partial<Record<Form, Partial<Wording>>>>>;
};

/** Whom a card addresses and who writes. The kind and the name decide neither. */
export type Voice = {
  plural?: boolean; // several recipients: "ihr" instead of "du"
  formal?: boolean; // "Sie", whether for one or several
  we?: boolean; // several senders: "wir" instead of "ich"
};
export type Form = "one" | "several" | "formal" | "oneWe" | "severalWe" | "formalWe";
/**
 * The form of a text, by the rules of its language. German has three ways to
 * address someone. English says "you" to everybody, so there only a card for
 * a couple differs from one for a single person.
 */
export function formOf(id: string, language: Language = "de", { plural, formal, we }: Voice = {}): Form {
  const german = language === "de";
  const recipient = german && formal ? "formal" : plural && (german || kindOf(id).category === "couples") ? "several" : "one";
  return we ? `${recipient}We` : recipient;
}

export const categories = [
  { id: "holidays", title: "Feiertage" },
  { id: "couples", title: "Hochzeit und Liebe" },
  { id: "personal", title: "Persönliches" },
] as const;

/**
 * One drawing each. "trim" decorates the envelope, "fall" is what drifts
 * across the page once the card is open (effects.ts). The envelopes are styled in
 * 13-occasion-cards.css.
 */
export const occasionDesigns: { id: string; title: string; trim: string; fall: Fall }[] = [
  { id: "candlelight", title: "Kerzenschein", trim: "ribbon", fall: "ember" },
  { id: "parcel", title: "Rote Schleife", trim: "ribbon", fall: "ember" },
  { id: "fir", title: "Tannenbaum", trim: "twine", fall: "snow" },
  { id: "starlight", title: "Winterabend", trim: "twine", fall: "snow" },
  { id: "sparkler", title: "Wunderkerze", trim: "confetti", fall: "spark" },
  { id: "fireworks", title: "Feuerwerk", trim: "confetti", fall: "rocket" },
  { id: "midnight", title: "Mitternacht", trim: "gilt", fall: "rocket" },
  { id: "firstlight", title: "Erster Morgen", trim: "gilt", fall: "glint" },
  { id: "wreath", title: "Blütenkranz", trim: "border", fall: "petal" },
  { id: "rings", title: "Zwei Ringe", trim: "border", fall: "petal" },
  { id: "rosewood", title: "Rosenholz", trim: "stitch", fall: "petal" },
  { id: "lantern", title: "Lampions", trim: "stitch", fall: "glint" },
  { id: "peony", title: "Pfingstrose", trim: "band", fall: "petal" },
  { id: "oak", title: "Eiche", trim: "band", fall: "leaf" },
  { id: "horizon", title: "Horizont", trim: "airmail", fall: "paper" },
  { id: "paperboat", title: "Papierschiff", trim: "airmail", fall: "paper" },
];

export const kinds: Kind[] = [
  {
    id: "holyeve",
    title: "Heiligabend",
    category: "holidays",
    dates: "fixed",
    designs: ["candlelight", "parcel"],
    forms: {
      de: {
        several: { message: "Ich denke heute an euch. Macht es euch gemütlich und genießt den Abend." },
        formal: {
          message: "Ich denke heute an Sie. Machen Sie es sich gemütlich und genießen Sie den Abend.",
          closing: "Mit herzlichen Grüßen",
        },
        oneWe: { message: "Wir denken heute an dich. Mach es dir gemütlich und genieß den Abend." },
        severalWe: { message: "Wir denken heute an euch. Macht es euch gemütlich und genießt den Abend." },
        formalWe: {
          message: "Wir denken heute an Sie. Machen Sie es sich gemütlich und genießen Sie den Abend.",
          closing: "Mit herzlichen Grüßen",
        },
      },
      en: {
        oneWe: { message: "We're thinking of you tonight. Have a lovely, cosy evening." },
      },
    },
    wording: {
      de: {
        envelope: "Zum Heiligen Abend für",
        headline: "Einen schönen Heiligabend",
        message: "Ich denke heute an dich. Mach es dir gemütlich und genieß den Abend.",
        closing: "Alles Liebe",
      },
      en: {
        envelope: "A Christmas Eve card for",
        headline: "A lovely Christmas Eve to you",
        message: "I'm thinking of you tonight. Have a lovely, cosy evening.",
        closing: "With love",
      },
    },
  },
  {
    id: "christmas",
    title: "Weihnachten",
    category: "holidays",
    dates: "fixed",
    designs: ["fir", "starlight"],
    forms: {
      de: {
        several: {
          message: "Ich wünsche euch schöne Feiertage, gutes Essen und eine gemütliche Zeit miteinander.",
        },
        formal: { message: "Ich wünsche Ihnen schöne Feiertage und eine gute Zeit mit Ihrer Familie." },
        oneWe: { message: "Wir wünschen dir schöne Feiertage, gutes Essen und eine gemütliche Zeit mit deinen Liebsten." },
        severalWe: {
          message: "Wir wünschen euch schöne Feiertage, gutes Essen und eine gemütliche Zeit miteinander.",
        },
        formalWe: { message: "Wir wünschen Ihnen schöne Feiertage und eine gute Zeit mit Ihrer Familie." },
      },
      en: {
        oneWe: { message: "We hope you have a lovely time with your family and plenty of good food." },
      },
    },
    wording: {
      de: {
        envelope: "Ein Weihnachtsgruß für",
        headline: "Frohe Weihnachten",
        message: "Ich wünsche dir schöne Feiertage, gutes Essen und eine gemütliche Zeit mit deinen Liebsten.",
        closing: "Frohe Festtage",
      },
      en: {
        envelope: "A Christmas card for",
        headline: "Merry Christmas",
        message: "I hope you have a lovely time with your family and plenty of good food.",
        closing: "Warm wishes",
      },
    },
  },
  {
    id: "silvester",
    title: "Silvester und Jahreswechsel",
    short: "Silvester",
    category: "holidays",
    dates: "fixed",
    designs: ["sparkler", "fireworks", "midnight", "firstlight"],
    forms: {
      de: {
        several: { message: "Feiert schön und kommt gut ins neue Jahr. Alles Liebe und viel Glück für euch." },
        formal: { message: "Kommen Sie gut ins neue Jahr. Ich wünsche Ihnen viel Glück und Gesundheit." },
        oneWe: { message: "Feier schön und komm gut ins neue Jahr. Wir freuen uns auf das neue Jahr mit dir." },
        severalWe: { message: "Feiert schön und kommt gut ins neue Jahr. Wir freuen uns auf das neue Jahr mit euch." },
        formalWe: { message: "Kommen Sie gut ins neue Jahr. Wir wünschen Ihnen viel Glück und Gesundheit." },
      },
    },
    // Read before and after midnight, so neither "tonight" nor "this year".
    wording: {
      de: {
        envelope: "Ein Silvestergruß für",
        headline: "Guten Rutsch",
        message: "Feier schön und komm gut ins neue Jahr. Alles Liebe und viel Glück für dich.",
        closing: "Bis nächstes Jahr",
      },
      en: {
        envelope: "A New Year's Eve card for",
        headline: "Happy New Year",
        message: "Enjoy the celebration, and have a good start into the new year.",
        closing: "See you next year",
      },
    },
  },
  {
    id: "newyear",
    title: "Neujahr",
    category: "holidays",
    retired: true,
    dates: "fixed",
    designs: ["midnight", "firstlight"],
    forms: {
      de: {
        several: { message: "Ich wünsche euch ein gutes Jahr und viel Zeit für das, was euch wichtig ist." },
        formal: { message: "Ich wünsche Ihnen ein gutes Jahr und viel Zeit für das, was Ihnen wichtig ist." },
        oneWe: { message: "Wir wünschen dir ein gutes Jahr und viel Zeit für das, was dir wichtig ist." },
        severalWe: { message: "Wir wünschen euch ein gutes Jahr und viel Zeit für das, was euch wichtig ist." },
        formalWe: { message: "Wir wünschen Ihnen ein gutes Jahr und viel Zeit für das, was Ihnen wichtig ist." },
      },
      en: {
        oneWe: { message: "We wish you a good year, with plenty of time for the things that matter to you." },
      },
    },
    wording: {
      de: {
        envelope: "Ein Neujahrsgruß für",
        headline: "Frohes neues Jahr",
        message: "Ich wünsche dir ein gutes Jahr und viel Zeit für das, was dir wichtig ist.",
        closing: "Auf ein gutes Jahr",
      },
      en: {
        envelope: "A New Year's card for",
        headline: "Happy New Year",
        message: "I wish you a good year, with plenty of time for the things that matter to you.",
        closing: "To a good year",
      },
    },
  },
  {
    id: "marriage",
    title: "Hochzeit",
    category: "couples",
    dates: "once",
    designs: ["wreath", "rings"],
    forms: {
      de: {
        several: {
          message: "Alles Liebe und ganz viel Glück für eure gemeinsame Zukunft. Ich freue mich mit euch.",
          closing: "Alles Liebe für euch",
        },
        formal: {
          message: "Alles Gute und viel Glück für Ihre gemeinsame Zukunft. Ich freue mich mit Ihnen.",
          closing: "Mit herzlichen Glückwünschen",
        },
        oneWe: { message: "Alles Liebe und ganz viel Glück für eure gemeinsame Zukunft. Wir freuen uns mit dir." },
        severalWe: {
          message: "Alles Liebe und ganz viel Glück für eure gemeinsame Zukunft. Wir freuen uns mit euch.",
          closing: "Alles Liebe für euch",
        },
        formalWe: {
          message: "Alles Gute und viel Glück für Ihre gemeinsame Zukunft. Wir freuen uns mit Ihnen.",
          closing: "Mit herzlichen Glückwünschen",
        },
      },
      en: {
        several: {
          message: "All my love for your life together. I'm so happy for you both.",
          closing: "All my love to you both",
        },
        oneWe: { message: "All our love for your life together. We're so happy for you.", closing: "All our love" },
        severalWe: {
          message: "All our love for your life together. We're so happy for you both.",
          closing: "All our love to you both",
        },
      },
    },
    wording: {
      de: {
        envelope: "Eine Hochzeitskarte für",
        headline: "Alles Liebe zur Hochzeit",
        message: "Alles Liebe und ganz viel Glück für eure gemeinsame Zukunft. Ich freue mich mit dir.",
        closing: "Alles Liebe für dich",
      },
      en: {
        envelope: "A wedding card for",
        headline: "On your wedding day",
        message: "All my love for your life together. I'm so happy for you.",
        closing: "All my love",
      },
    },
  },
  {
    id: "wedding",
    title: "Hochzeitstag",
    category: "couples",
    dates: "yearly",
    designs: ["rosewood", "lantern"],
    // Speaks for everyone as it is.
    forms: {},
    wording: {
      de: {
        envelope: "Zum Hochzeitstag für",
        headline: "Alles Liebe zum Hochzeitstag",
        message: "Auf viele weitere gemeinsame Jahre.",
        closing: "Von Herzen",
      },
      en: {
        envelope: "An anniversary card for",
        headline: "Happy wedding anniversary",
        message: "To many more years together.",
        closing: "With love",
      },
    },
  },
  {
    id: "anniversary",
    title: "Jahrestag",
    category: "couples",
    dates: "yearly",
    designs: ["rosewood", "lantern"],
    // Speaks for everyone as it is.
    forms: {},
    wording: {
      de: {
        envelope: "Zum Jahrestag für",
        headline: "Alles Liebe zum Jahrestag",
        message: "Auf viele weitere gemeinsame Jahre.",
        closing: "Von Herzen",
      },
      en: {
        envelope: "An anniversary card for",
        headline: "Happy anniversary",
        message: "To many more years together.",
        closing: "With love",
      },
    },
  },
  {
    id: "mothersday",
    title: "Muttertag",
    category: "holidays",
    dates: "movable",
    designs: ["peony", "oak"],
    forms: {
      de: {
        several: { message: "Danke für alles. Ich wünsche euch heute einen schönen Tag.", closing: "Hab euch lieb" },
        formal: { message: "Danke für alles. Ich wünsche Ihnen heute einen schönen Tag.", closing: "Von Herzen" },
        oneWe: {
          message: "Danke für alles. Wir wünschen dir heute einen schönen Tag.",
          closing: "Wir haben dich lieb",
        },
        severalWe: {
          message: "Danke für alles. Wir wünschen euch heute einen schönen Tag.",
          closing: "Wir haben euch lieb",
        },
        formalWe: { message: "Danke für alles. Wir wünschen Ihnen heute einen schönen Tag.", closing: "Von Herzen" },
      },
      en: {
        oneWe: { message: "Thank you for everything. We hope you have a lovely day.", closing: "We love you" },
      },
    },
    wording: {
      de: {
        envelope: "Zum Muttertag für",
        headline: "Alles Liebe zum Muttertag",
        message: "Danke für alles. Ich wünsche dir heute einen schönen Tag.",
        closing: "Hab dich lieb",
      },
      en: {
        envelope: "A Mother's Day card for",
        headline: "Happy Mother's Day",
        message: "Thank you for everything. I hope you have a lovely day.",
        closing: "Love you",
      },
    },
  },
  {
    id: "fathersday",
    title: "Vatertag",
    category: "holidays",
    dates: "movable",
    designs: ["oak", "peony"],
    forms: {
      de: {
        several: { message: "Danke für alles. Ich wünsche euch heute einen schönen Tag.", closing: "Hab euch lieb" },
        formal: { message: "Danke für alles. Ich wünsche Ihnen heute einen schönen Tag.", closing: "Von Herzen" },
        oneWe: {
          message: "Danke für alles. Wir wünschen dir heute einen schönen Tag.",
          closing: "Wir haben dich lieb",
        },
        severalWe: {
          message: "Danke für alles. Wir wünschen euch heute einen schönen Tag.",
          closing: "Wir haben euch lieb",
        },
        formalWe: { message: "Danke für alles. Wir wünschen Ihnen heute einen schönen Tag.", closing: "Von Herzen" },
      },
      en: {
        oneWe: { message: "Thank you for everything. We hope you have a lovely day.", closing: "We love you" },
      },
    },
    wording: {
      de: {
        envelope: "Zum Vatertag für",
        headline: "Alles Liebe zum Vatertag",
        message: "Danke für alles. Ich wünsche dir heute einen schönen Tag.",
        closing: "Hab dich lieb",
      },
      en: {
        envelope: "A Father's Day card for",
        headline: "Happy Father's Day",
        message: "Thank you for everything. I hope you have a lovely day.",
        closing: "Love you",
      },
    },
  },
  {
    id: "milestone",
    title: "Meilenstein",
    category: "personal",
    dates: "once",
    designs: ["horizon", "paperboat"],
    forms: {
      de: {
        several: { message: "Ich freue mich mit euch und wünsche euch weiterhin alles Gute." },
        formal: { message: "Ich freue mich mit Ihnen und wünsche Ihnen weiterhin alles Gute." },
        oneWe: { message: "Wir freuen uns mit dir und wünschen dir weiterhin alles Gute." },
        severalWe: { message: "Wir freuen uns mit euch und wünschen euch weiterhin alles Gute." },
        formalWe: { message: "Wir freuen uns mit Ihnen und wünschen Ihnen weiterhin alles Gute." },
      },
      en: {
        oneWe: { message: "We're happy for you and wish you all the best for what comes next." },
      },
    },
    wording: {
      de: {
        envelope: "Ein Glückwunsch für",
        headline: "Herzlichen Glückwunsch",
        message: "Ich freue mich mit dir und wünsche dir weiterhin alles Gute.",
        closing: "Von Herzen",
      },
      en: {
        envelope: "Congratulations to",
        headline: "Congratulations",
        message: "I'm happy for you and wish you all the best for what comes next.",
        closing: "With love",
      },
    },
  },
  {
    id: "nameday",
    title: "Namenstag",
    category: "personal",
    dates: "yearly",
    designs: ["horizon", "paperboat"],
    forms: {
      de: {
        several: { message: "Ich denke heute an euch und wünsche euch einen schönen Tag." },
        formal: { message: "Ich denke heute an Sie und wünsche Ihnen einen schönen Tag.", closing: "Alles Gute" },
        oneWe: { message: "Wir denken heute an dich und wünschen dir einen schönen Tag." },
        severalWe: { message: "Wir denken heute an euch und wünschen euch einen schönen Tag." },
        formalWe: { message: "Wir denken heute an Sie und wünschen Ihnen einen schönen Tag.", closing: "Alles Gute" },
      },
      en: {
        oneWe: { message: "We're thinking of you today and hope you have a lovely day." },
      },
    },
    wording: {
      de: {
        envelope: "Zum Namenstag für",
        headline: "Alles Liebe zum Namenstag",
        message: "Ich denke heute an dich und wünsche dir einen schönen Tag.",
        closing: "Alles Liebe",
      },
      en: {
        envelope: "A name day card for",
        headline: "Happy name day",
        message: "I'm thinking of you today and hope you have a lovely day.",
        closing: "All the best",
      },
    },
  },
  {
    // Neutral throughout: it can also be a sad day.
    id: "custom",
    title: "Eigener Anlass",
    category: "personal",
    dates: "either",
    designs: ["horizon", "paperboat"],
    forms: {
      de: {
        several: { headline: "Ich denke an euch", message: "Heute bin ich in Gedanken bei euch." },
        formal: { headline: "Ich denke an Sie", message: "Heute bin ich in Gedanken bei Ihnen." },
        oneWe: { headline: "Wir denken an dich", message: "Heute sind wir in Gedanken bei dir." },
        severalWe: { headline: "Wir denken an euch", message: "Heute sind wir in Gedanken bei euch." },
        formalWe: { headline: "Wir denken an Sie", message: "Heute sind wir in Gedanken bei Ihnen." },
      },
      en: {
        oneWe: { headline: "We're thinking of you", message: "You're on our minds today." },
      },
    },
    wording: {
      de: {
        envelope: "Eine Karte für",
        headline: "Ich denke an dich",
        message: "Heute bin ich in Gedanken bei dir.",
        closing: "Von Herzen",
      },
      en: {
        envelope: "A card for",
        headline: "I'm thinking of you",
        message: "You're on my mind today.",
        closing: "With love",
      },
    },
  },
];

export function kindOf(id: string) {
  return kinds.find((k) => k.id === id) ?? kinds[kinds.length - 1];
}

/** The standard text of a card in the form it was written for. */
export function wordingOf(id: string, language: Language = "de", voice: Voice = {}): Wording {
  const kind = kindOf(id);
  return { ...kind.wording[language], ...kind.forms[language]?.[formOf(id, language, voice)] };
}

export function occasionDesign(id: string) {
  return occasionDesigns.find((d) => d.id === id) ?? occasionDesigns[0];
}
