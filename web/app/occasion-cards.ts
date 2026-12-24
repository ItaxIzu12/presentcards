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
  /** Used while the card has no text of its own. */
  wording: Record<Language, Wording>;
  /** The German parts that differ for several recipients. Couples are always two, English makes no difference. */
  plural?: Partial<Wording>;
};

export const categories = [
  { id: "holidays", title: "Feiertage" },
  { id: "couples", title: "Hochzeit und Liebe" },
  { id: "personal", title: "Persönliches" },
] as const;

/**
 * One drawing each. "trim" decorates the envelope, "fall" is what drifts
 * across the page once the card is open. Both are styled in 13-occasion-cards.css.
 */
export const occasionDesigns = [
  { id: "candlelight", title: "Kerzenschein", symbol: "candle", trim: "ribbon", fall: "ember" },
  { id: "parcel", title: "Rote Schleife", symbol: "star", trim: "ribbon", fall: "ember" },
  { id: "fir", title: "Tannenzweig", symbol: "star", trim: "twine", fall: "snow" },
  { id: "starlight", title: "Winterabend", symbol: "star", trim: "twine", fall: "snow" },
  { id: "sparkler", title: "Wunderkerze", symbol: "spark", trim: "confetti", fall: "spark" },
  { id: "fireworks", title: "Feuerwerk", symbol: "star", trim: "confetti", fall: "paper" },
  { id: "midnight", title: "Mitternacht", symbol: "spark", trim: "gilt", fall: "spark" },
  { id: "firstlight", title: "Erster Morgen", symbol: "sun", trim: "gilt", fall: "glint" },
  { id: "wreath", title: "Blütenkranz", symbol: "flowers", trim: "border", fall: "petal" },
  { id: "rings", title: "Zwei Ringe", symbol: "rings", trim: "border", fall: "petal" },
  { id: "rosewood", title: "Rosenholz", symbol: "hearts", trim: "stitch", fall: "petal" },
  { id: "lantern", title: "Lichterkette", symbol: "hearts", trim: "stitch", fall: "glint" },
  { id: "peony", title: "Pfingstrose", symbol: "flowers", trim: "band", fall: "petal" },
  { id: "oak", title: "Eichenlaub", symbol: "leaf", trim: "band", fall: "leaf" },
  { id: "horizon", title: "Horizont", symbol: "sun", trim: "airmail", fall: "paper" },
  { id: "paperboat", title: "Papierschiff", symbol: "wave", trim: "airmail", fall: "paper" },
];

export const kinds: Kind[] = [
  {
    id: "holyeve",
    title: "Heiligabend",
    category: "holidays",
    dates: "fixed",
    designs: ["candlelight", "parcel"],
    plural: { message: "Ich denke heute Abend an euch und wünsche euch ein paar friedliche Stunden." },
    wording: {
      de: {
        envelope: "Zum Heiligen Abend für",
        headline: "Einen schönen Heiligabend",
        message: "Ich denke heute Abend an dich und wünsche dir ein paar friedliche Stunden.",
        closing: "Alles Liebe",
      },
      en: {
        envelope: "A Christmas Eve card for",
        headline: "A lovely Christmas Eve to you",
        message: "I'm thinking of you tonight and wish you a few peaceful hours.",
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
    plural: { message: "Ich wünsche euch ruhige Feiertage, gutes Essen und Menschen um euch, die ihr gern habt." },
    wording: {
      de: {
        envelope: "Ein Weihnachtsgruß für",
        headline: "Frohe Weihnachten",
        message: "Ich wünsche dir ruhige Feiertage, gutes Essen und Menschen um dich, die du gern hast.",
        closing: "Frohe Festtage",
      },
      en: {
        envelope: "A Christmas card for",
        headline: "Merry Christmas",
        message: "I wish you peaceful days, good food and the people you love around you.",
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
    plural: { message: "Feiert schön und kommt gut hinüber. Alles Gute für euer neues Jahr." },
    // Read before and after midnight, so neither "tonight" nor "this year".
    wording: {
      de: {
        envelope: "Ein Silvestergruß für",
        headline: "Guten Rutsch",
        message: "Feier schön und komm gut hinüber. Alles Gute für dein neues Jahr.",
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
    plural: { message: "Ich wünsche euch ein gutes Jahr und viel Zeit für das, was euch wichtig ist." },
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
    wording: {
      de: {
        envelope: "Eine Hochzeitskarte für",
        headline: "Alles Liebe zur Hochzeit",
        message: "Alles Liebe für euren gemeinsamen Lebensweg. Ich freue mich mit euch.",
        closing: "Alles Liebe für euch",
      },
      en: {
        envelope: "A wedding card for",
        headline: "On your wedding day",
        message: "All my love for your life together. I'm so happy for you both.",
        closing: "All my love to you both",
      },
    },
  },
  {
    id: "wedding",
    title: "Hochzeitstag",
    category: "couples",
    dates: "yearly",
    designs: ["rosewood", "lantern"],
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
    plural: { message: "Danke für alles. Ich wünsche euch heute einen schönen Tag.", closing: "Hab euch lieb" },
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
    plural: { message: "Danke für alles. Ich wünsche euch heute einen schönen Tag.", closing: "Hab euch lieb" },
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
    plural: { message: "Ich freue mich mit euch und wünsche euch alles Gute für das, was jetzt kommt." },
    wording: {
      de: {
        envelope: "Ein Glückwunsch für",
        headline: "Herzlichen Glückwunsch",
        message: "Ich freue mich mit dir und wünsche dir alles Gute für das, was jetzt kommt.",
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
    plural: { message: "Ich denke heute an euch und wünsche euch einen schönen Tag." },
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
    plural: { headline: "Ich denke an euch", message: "Heute bin ich in Gedanken bei euch." },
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

/** The standard text of a card, addressed to one person or to several. */
export function wordingOf(id: string, language: Language = "de", plural = false): Wording {
  const kind = kindOf(id);
  return { ...kind.wording[language], ...(plural && language === "de" ? kind.plural : {}) };
}

export function occasionDesign(id: string) {
  return occasionDesigns.find((d) => d.id === id) ?? occasionDesigns[0];
}
