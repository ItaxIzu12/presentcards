// Text library of the occasions area: occasion → language → topic → tones.
// This file speaks as one person to one person ("ich" and "du"). Every other
// form of address has a file of its own, see occasion-library.ts.
// Birthday texts live in wishes.ts and never appear here. The rules are the
// same: plain and personal, no invented memories, no exclamation marks.
// scripts/check_wishes.py checks both files.
import { group, occasions, type Group } from "./wishes";
import type { OccasionKind } from "./app/occasion-cards";

/** Texts on one subject. Most occasions have one, "custom" has many. */
export type Topic = { name: string; groups: Group[] };
export type TextSet = { topics: Topic[]; closings: string[] };
/** An occasion with a single topic. */
export const set = (name: string, closings: string[], ...groups: Group[]): TextSet => ({
  topics: [{ name, groups }],
  closings,
});

export const from = (name: string): Topic => occasions.find((o) => o.name === name)!;
/** One tone of a shared topic. The others there address several people. */
export const only = (name: string, tone: string): Topic => ({
  name,
  groups: from(name).groups.filter((g) => g.tone === tone),
});
export const some = (tone: string, ...texts: Group["texts"]): Group => ({ tone, texts });
const parents = from("Muttertag & Vatertag").groups;
const home = from("Neues Zuhause").groups;
const birth = from("Geburt & Taufe").groups;

// By relationship and situation, next to the tones each occasion already has.
const christmasTeam = group(
  "Kollegial",
  [
    "Frohe Weihnachten aus dem Team",
    "Danke für die schöne Zusammenarbeit in diesem Jahr. Genieß die freien Tage und erhol dich gut.",
  ],
  [
    "Schöne Feiertage",
    "Ich wünsche dir ein paar entspannte Tage mit deiner Familie. Wir sehen uns im neuen Jahr.",
  ],
  [
    "Frohes Fest und guten Rutsch",
    "Vielen Dank für dieses Jahr. Lass die Arbeit jetzt mal liegen und mach es dir gemütlich.",
  ],
);
const christmasQuiet = group(
  "Nach einem schweren Jahr",
  [
    "Ich denke an dich",
    "Dieses Weihnachten ist bestimmt nicht einfach für dich. Fühl dich fest gedrückt. Ich bin für dich da, auch an den Feiertagen.",
  ],
  [
    "Ein lieber Weihnachtsgruß",
    "Ich hoffe, du hast trotz allem ein paar schöne Stunden. Wenn du reden möchtest, ruf mich jederzeit an.",
  ],
  [
    "Ruhige Weihnachten für dich",
    "Es war ein schweres Jahr. Ich wünsche dir viel Kraft und liebe Menschen um dich.",
  ],
);
const newyearQuiet = group(
  "Nach einem schweren Jahr",
  [
    "Alles Liebe fürs neue Jahr",
    "Das letzte Jahr war schwer genug. Ich wünsche dir von Herzen, dass jetzt bessere Zeiten kommen.",
  ],
  [
    "Ich denke an dich",
    "Für das neue Jahr wünsche ich dir ganz viel Kraft und Zuversicht. Du bist nicht allein.",
  ],
  [
    "Auf ein besseres Jahr",
    "Ich drücke dir ganz fest die Daumen, dass es wieder bergauf geht. Wenn du mich brauchst, bin ich da.",
  ],
);
const newyearTeam = group(
  "Kollegial",
  [
    "Frohes neues Jahr",
    "Auf ein gutes Jahr und weiterhin so gute Zusammenarbeit. Komm gut rein.",
  ],
  [
    "Alles Gute fürs neue Jahr",
    "Hoffentlich hattest du schöne freie Tage. Dir einen guten Start in den Januar.",
  ],
  [
    "Ein gesundes neues Jahr",
    "Viel Glück, Erfolg und Gesundheit für dich. Ich freue mich auf das nächste Jahr mit dir im Team.",
  ],
);
const grandparents = group(
  "Großeltern",
  [
    "Alles Liebe für dich",
    "Du bist einfach die beste Unterstützung, die man sich wünschen kann. Danke, dass es dich gibt.",
  ],
  [
    "Ich hab dich lieb",
    "Danke für alles, was du für mich tust. Ich freue mich, wenn ich dich bald wieder besuche.",
  ],
  [
    "Liebe Grüße an dich",
    "Ich denke heute an dich und drück dich ganz fest. Bleib gesund.",
  ],
);
const chosenFamily = group(
  "Wie ein Elternteil",
  [
    "Danke, dass es dich gibt",
    "Du bist wie ein Elternteil für mich. Ich bin so froh, dass du in meinem Leben bist.",
  ],
  [
    "Danke für alles",
    "Du hast mich immer behandelt wie dein eigenes Kind. Das werde ich dir nie vergessen.",
  ],
  [
    "Heute auch für dich",
    "Du gehörst für mich einfach zur Familie. Ich hab dich sehr lieb.",
  ],
);
const christmasTeamEn = group(
  "For colleagues",
  [
    "Happy Christmas from the team",
    "Thank you for all your hard work this year. Enjoy the time off and have a good rest.",
  ],
  [
    "Happy holidays",
    "Have a lovely break with your family. See you in the new year.",
  ],
  [
    "Merry Christmas and a happy new year",
    "It's been great working with you this year. Now switch off and enjoy yourself.",
  ],
);
const christmasQuietEn = group(
  "After a hard year",
  [
    "Thinking of you",
    "I know Christmas won't be easy this year. Sending you a big hug. I'm here if you need me.",
  ],
  [
    "Sending you love this Christmas",
    "I hope you get to have some nice moments in spite of everything. Call me any time you want to talk.",
  ],
  [
    "Take care this Christmas",
    "It's been a tough year. I'm wishing you strength and good people around you.",
  ],
);
const newyearQuietEn = group(
  "After a hard year",
  [
    "Wishing you a better year",
    "Last year was hard enough. I really hope things get easier for you now.",
  ],
  [
    "Thinking of you",
    "I hope the new year brings you strength and a bit of hope. You're not alone.",
  ],
  [
    "Here's to brighter days",
    "I'm keeping my fingers crossed for you. If you need me, I'm here.",
  ],
);
const grandparentsEn = group(
  "For grandparents",
  [
    "Lots of love to you",
    "You're the best support anyone could ask for. Thank you for everything.",
  ],
  [
    "I love you",
    "Thank you for all you do for me. I can't wait to come and see you again.",
  ],
  [
    "Thinking of you today",
    "Sending you a big hug. Take care of yourself and stay well.",
  ],
);

const christmasLove = group(
  "Partnerschaft",
  [
    "Frohe Weihnachten, mein Schatz",
    "Mit dir ist Weihnachten am schönsten. Ich freue mich auf ein paar gemütliche Tage zu zweit.",
  ],
  [
    "Frohe Weihnachten, mein Herz",
    "Mein schönstes Geschenk habe ich schon, nämlich dich. Ich liebe dich.",
  ],
  [
    "Alles Liebe zu Weihnachten",
    "Hauptsache, wir sind zusammen. Mehr brauche ich nicht unterm Baum.",
  ],
);

const christmasPlain = group(
  "Schlicht",
  [
    "Frohe Weihnachten",
    "Hab schöne Feiertage und komm gut ins neue Jahr.",
  ],
  [
    "Schöne Feiertage",
    "Liebe Grüße und eine schöne Weihnachtszeit für dich.",
  ],
  [
    "Gesegnete Weihnachten",
    "Ich wünsche dir ein frohes und friedliches Fest.",
  ],
);

const newyearLove = group(
  "Partnerschaft",
  [
    "Frohes neues Jahr, mein Schatz",
    "Ich freue mich auf alles, was wir dieses Jahr zusammen erleben. Ich liebe dich.",
  ],
  [
    "Auf unser neues Jahr",
    "Mit dir kann das Jahr nur gut werden. Einen dicken Kuss für dich.",
  ],
  [
    "Happy New Year, mein Herz",
    "Lass uns ganz viel Schönes machen dieses Jahr. Hauptsache, wir zwei.",
  ],
);

const newyearElegant = group(
  "Elegant",
  [
    "Ein frohes und gesundes neues Jahr",
    "Alles Gute, viel Glück und Zufriedenheit für dich und deine Familie.",
  ],
  [
    "Die besten Wünsche zum neuen Jahr",
    "Möge dir das neue Jahr Gesundheit, Glück und Erfolg bringen.",
  ],
  [
    "Alles Gute zum Jahreswechsel",
    "Für das neue Jahr wünsche ich dir von Herzen nur das Beste.",
  ],
);

const anniversaryPlain = group(
  "Schlicht",
  ["Alles Liebe zum Jahrestag", "Schön, dass wir uns haben."],
  [
    "Happy Jahrestag",
    "Ich liebe dich. Auf viele weitere Jahre.",
  ],
  ["Auf uns", "Ich bin so froh, dass ich dich habe."],
);

const inLaws = group(
  "Schwiegereltern",
  [
    "Alles Liebe für dich",
    "Danke, dass du mich so herzlich in die Familie aufgenommen hast. Hab einen schönen Tag.",
  ],
  [
    "Danke für alles",
    "Ich fühle mich bei dir immer willkommen. Das ist etwas ganz Besonderes für mich.",
  ],
  [
    "Ein lieber Gruß an dich",
    "Bessere Schwiegereltern könnte ich mir nicht wünschen. Lass dich heute verwöhnen.",
  ],
);

const milestoneHumour = group(
  "Mit Humor",
  [
    "Na endlich",
    "Glückwunsch. Ich wusste doch, dass du das schaffst.",
  ],
  [
    "Du hast es echt durchgezogen",
    "Respekt. Jetzt gibst du aber einen aus, oder?",
  ],
  [
    "Geschafft",
    "Ab heute darfst du ein paar Wochen lang angeben. Du hast es dir verdient.",
  ],
);

const namedayFamily = group(
  "Familie",
  [
    "Alles Liebe zum Namenstag",
    "Ich hab dich lieb und denke heute an dich. Lass es dir gut gehen.",
  ],
  [
    "Herzlichen Glückwunsch zum Namenstag",
    "Fühl dich ganz fest gedrückt. Ich hoffe, wir sehen uns bald.",
  ],
  [
    "Alles Gute zu deinem Namenstag",
    "Gönn dir heute ein Stück Kuchen. Ganz liebe Grüße an dich.",
  ],
);

const christmasLoveEn = group(
  "For your partner",
  [
    "Merry Christmas, my love",
    "Christmas is always best with you. I can't wait for a few cosy days, just us.",
  ],
  [
    "Happy Christmas, darling",
    "I've already got the best present, and that's you. I love you.",
  ],
  [
    "All my love this Christmas",
    "As long as we're together, I don't need anything under the tree.",
  ],
);

const christmasPlainEn = group(
  "Short and simple",
  ["Merry Christmas", "Have a lovely time and a happy new year."],
  [
    "Season's greetings",
    "Enjoy the holidays and take care.",
  ],
  [
    "Wishing you a blessed Christmas",
    "Peace and joy to you and your family.",
  ],
);

const newyearElegantEn = group(
  "Elegant",
  [
    "A happy and healthy new year",
    "All the best to you and your family for the year ahead.",
  ],
  [
    "Best wishes for the new year",
    "May it bring you health, happiness and success.",
  ],
  ["Warmest wishes for the year ahead", "I wish you nothing but the best."],
);

const milestoneHumourEn = group(
  "Light-hearted",
  [
    "At last",
    "Congratulations. I always knew you could do it.",
  ],
  [
    "You actually did it",
    "Well done you. So the drinks are on you, right?",
  ],
  [
    "Nailed it",
    "You're allowed to brag about this for at least a month. You've earned it.",
  ],
);

/**
 * Greetings for the new year, part of New Year's Eve. The card opens on
 * 31 December, so none of them says "this year" when it means the new one.
 */
const newYearGroups = [
  ...from("Neujahr").groups,
  newyearElegant,
  newyearLove,
  newyearTeam,
  newyearQuiet,
];
const newYearGroupsEn = [
    group(
      "Warm",
      [
        "Happy New Year",
        "Wishing you health, happiness and lots of good times. Hope to see you soon.",
      ],
      [
        "Happy New Year to you",
        "All the best to you and your family. Let's hope it's a good one.",
      ],
      [
        "Have a great new year",
        "I hope this is a really good year for you. Take care, and let's catch up soon.",
      ],
    ),
    group(
      "Light-hearted",
      [
        "Happy New Year from me",
        "My resolutions never make it past January. But I do mean it about seeing you more often.",
      ],
      [
        "New year, same old us",
        "Here's to plenty of days off, not much stress and no hangovers.",
      ],
      [
        "Cheers to the new year",
        "If it turns out to be a bad one, at least we'll have each other to moan to.",
      ],
    ),
    newyearElegantEn,
    newyearQuietEn,
];

/** Valentine's Day and Chinese New Year are in occasion-texts-world.ts. */
export const occasionTexts: Partial<Record<OccasionKind, Record<"de" | "en", TextSet>>> = {
  holyeve: {
    de: {
      topics: [
        {
          name: "Heiligabend",
          groups: [
            group(
              "Herzlich",
              [
                "Schönen Heiligabend",
                "Mach es dir gemütlich und genieß den Abend mit deinen Lieben. Frohe Weihnachten.",
              ],
              [
                "Frohe Weihnachten zum Heiligabend",
                "Ich denke heute an dich und drück dich ganz fest. Hab einen schönen Abend.",
              ],
              [
                "Alles Liebe zum Heiligen Abend",
                "Ich hoffe, du kannst den Abend richtig genießen, mit gutem Essen und lieben Menschen.",
              ],
            ),
            group(
              "Elegant",
              [
                "Einen besinnlichen Heiligabend",
                "Dir und deiner Familie wünsche ich ein friedliches und frohes Weihnachtsfest.",
              ],
              [
                "Herzliche Grüße zum Heiligen Abend",
                "Danke für deine Freundschaft. Ich wünsche dir einen ruhigen Abend und gesegnete Weihnachten.",
              ],
              [
                "Frohe und gesegnete Weihnachten",
                "Möge dieser Abend dir und deinen Lieben Freude und Frieden bringen.",
              ],
            ),
            group(
              "Humorvoll",
              [
                "Ho, ho, ho",
                "Ich hoffe, du warst brav. Falls nicht, frohe Weihnachten trotzdem.",
              ],
              [
                "Frohe Bescherung",
                "Freu dich auch über die Socken. Hab einen schönen Heiligabend.",
              ],
              [
                "Lass es dir schmecken",
                "Kalorien zählen heute nicht. Schönen Heiligabend und iss für mich mit.",
              ],
            ),
            group(
              "Partnerschaft",
              [
                "Frohe Weihnachten, mein Schatz",
                "Ich freue mich auf den Abend mit dir. Du bist mein schönstes Geschenk.",
              ],
              [
                "Für dich zum Heiligabend",
                "Kerzen an, Handy aus, und dann nur noch wir zwei. Ich liebe dich.",
              ],
              [
                "Ich liebe dich",
                "Bevor gleich der ganze Trubel losgeht, wollte ich dir das noch sagen. Frohe Weihnachten, mein Herz.",
              ],
            ),
            group(
              "Aus der Ferne",
              [
                "Heute wäre ich gern bei dir",
                "Schade, dass wir nicht zusammen feiern können. Ich rufe dich später an. Frohe Weihnachten.",
              ],
              [
                "Frohe Weihnachten aus der Ferne",
                "Ich vermisse dich heute besonders. Hab trotzdem einen schönen Abend und lass dich drücken.",
              ],
              [
                "Liebe Weihnachtsgrüße",
                "Auch wenn ich heute nicht dabei bin, denke ich an dich. Wir sehen uns hoffentlich ganz bald.",
              ],
            ),
            group(
              "Nach einem schweren Jahr",
              [
                "Ich denke heute an dich",
                "Der Heiligabend ist dieses Mal bestimmt schwer für dich. Fühl dich umarmt. Du kannst mich jederzeit anrufen.",
              ],
              [
                "Ein lieber Gruß zum Heiligabend",
                "Du musst heute nicht in Weihnachtsstimmung sein. Mach einfach das, was dir guttut.",
              ],
              [
                "Du bist nicht allein",
                "Wenn du heute reden magst oder Gesellschaft brauchst, melde dich bei mir. Ich bin da.",
              ],
            ),
          ],
        },
      ],
      closings: ["Von Herzen", "Alles Liebe", "Bis ganz bald"],
    },
    en: {
      topics: [
        {
          name: "Christmas Eve",
          groups: [
            group(
              "Warm",
              [
                "Merry Christmas Eve",
                "Have a lovely, cosy evening with your family. Merry Christmas.",
              ],
              [
                "Thinking of you tonight",
                "Sending you a big Christmas hug. Hope to see you soon.",
              ],
              [
                "Happy Christmas Eve",
                "I hope you have a great evening with good food and your favourite people.",
              ],
            ),
            group(
              "Elegant",
              [
                "A peaceful Christmas Eve to you",
                "Wishing you and your family a calm evening and a very happy Christmas.",
              ],
              [
                "Warm wishes on Christmas Eve",
                "Thank you for being such a good friend. Have a wonderful Christmas.",
              ],
              [
                "A blessed Christmas to you",
                "May this evening bring you and your family joy and peace.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "Ho ho ho",
                "I hope you've been good this year. If not, merry Christmas anyway.",
              ],
              [
                "Time for presents",
                "Be nice about the socks. Have a great Christmas Eve.",
              ],
              [
                "Calories don't count tonight",
                "Enjoy your dinner and have some for me too. Merry Christmas.",
              ],
            ),
            group(
              "After a hard year",
              [
                "Thinking of you tonight",
                "I know this evening is going to be hard. Sending you a hug. You can call me any time.",
              ],
              [
                "A little note for Christmas Eve",
                "You don't have to feel festive. Just do whatever feels right for you.",
              ],
              [
                "You're not alone",
                "If you want to talk or would like some company tonight, just let me know.",
              ],
            ),
          ],
        },
      ],
      closings: ["With love", "Warm wishes", "See you very soon"],
    },
  },
  christmas: {
    de: {
      topics: [
        {
          name: "Weihnachten",
          groups: [
            ...from("Weihnachten").groups.filter((g) => g.tone !== "Familie"),
            some("Familie", from("Weihnachten").groups[1].texts[1]),
            christmasLove,
            christmasPlain,
            christmasTeam,
            christmasQuiet,
          ],
        },
      ],
      closings: ["Frohe Festtage", "Von Herzen", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "Christmas",
          groups: [
            group(
              "Warm",
              [
                "Merry Christmas to you and your family",
                "Have a wonderful time, eat well and get some rest.",
              ],
              [
                "Happy Christmas",
                "I'm thinking of you. Enjoy the holidays and take it easy.",
              ],
              [
                "Merry Christmas, with love",
                "I hope you have a lovely few days with your family. See you in the new year.",
              ],
            ),
            group(
              "Elegant",
              [
                "Season's greetings to you",
                "Wishing you a peaceful Christmas and all the best for the new year.",
              ],
              [
                "Warmest wishes this Christmas",
                "Health, happiness and a good start to the new year for you and your family.",
              ],
              [
                "Wishing you a joyful Christmas",
                "Thank you for this past year. I hope you have a wonderful time.",
              ],
            ),
            christmasLoveEn,
            christmasPlainEn,
            christmasTeamEn,
            christmasQuietEn,
          ],
        },
      ],
      closings: ["Warm wishes", "With love", "See you soon"],
    },
  },
  silvester: {
    de: {
      topics: [
        {
          name: "Silvester",
          groups: [
            group(
              "Herzlich",
              [
                "Guten Rutsch",
                "Hab einen tollen Abend und komm gut ins neue Jahr. Wir hören uns.",
              ],
              [
                "Einen guten Rutsch ins neue Jahr",
                "Danke für ein schönes Jahr mit dir. Ich stoße heute auf dich an.",
              ],
              [
                "Komm gut rüber",
                "Hab einen tollen Silvesterabend, und für das neue Jahr nur das Beste.",
              ],
            ),
            group(
              "Elegant",
              [
                "Einen schönen Jahreswechsel",
                "Ich wünsche dir einen festlichen Abend und ein gesundes, glückliches neues Jahr.",
              ],
              [
                "Die besten Wünsche zum Jahreswechsel",
                "Alles Gute für dich und deine Familie. Kommt gut ins neue Jahr.",
              ],
              [
                "Alles Gute zu Silvester",
                "Auf einen schönen Ausklang und einen guten Start ins neue Jahr.",
              ],
            ),
            group(
              "Humorvoll",
              [
                "Guten Rutsch, aber fall nicht hin",
                "Feier schön und trink nicht zu viel. Oder doch, ist ja nur einmal im Jahr.",
              ],
              [
                "Prost",
                "Auf das alte Jahr, auf das neue Jahr und auf uns. Lass es krachen.",
              ],
              [
                "Dinner for One",
                "Hoffentlich nicht bei dir. Hab einen lustigen Abend und viel Raclette.",
              ],
            ),
            group(
              "Partnerschaft",
              [
                "Guten Rutsch, mein Schatz",
                "Ich freue mich auf Mitternacht und auf den ersten Kuss im neuen Jahr.",
              ],
              [
                "Auf unser nächstes Jahr",
                "Danke für das letzte Jahr mit dir. Ich liebe dich.",
              ],
              [
                "Mit dir ins neue Jahr",
                "Einen schöneren Start kann ich mir nicht vorstellen. Ich liebe dich.",
              ],
            ),
            group(
              "Kollegial",
              [
                "Guten Rutsch",
                "Danke für die gute Zusammenarbeit. Erhol dich gut, wir sehen uns im Januar.",
              ],
              [
                "Einen guten Start ins neue Jahr",
                "Schalt mal richtig ab und feier schön. Bis nächstes Jahr.",
              ],
              [
                "Guten Rutsch aus dem Team",
                "Einen schönen Silvesterabend für dich und alles Gute für das neue Jahr.",
              ],
            ),
            group(
              "Nach einem schweren Jahr",
              [
                "Ich denke an dich",
                "Das war kein leichtes Jahr für dich. Ich hoffe so sehr, dass das nächste besser wird.",
              ],
              [
                "Ein lieber Gruß zu Silvester",
                "Wenn dir heute nicht nach Feiern ist, ist das völlig in Ordnung. Ruf gern an, wenn du magst.",
              ],
              [
                "Alles Liebe für dich",
                "Ich wünsche dir viel Kraft und einen guten Start in ein leichteres Jahr. Fühl dich gedrückt.",
              ],
            ),
          ],
        },
        { name: "Neues Jahr", groups: newYearGroups },
      ],
      closings: ["Feier schön", "Von Herzen", "Bis nächstes Jahr", "Auf ein gutes Jahr"],
    },
    en: {
      topics: [
        {
          name: "New Year's Eve",
          groups: [
            group(
              "Warm",
              [
                "Happy New Year",
                "Have a great night and a good start to the new year. Talk soon.",
              ],
              [
                "Cheers to you",
                "Thank you for a lovely year. I'll be raising a glass to you tonight.",
              ],
              [
                "Have a great New Year's Eve",
                "Enjoy the party and all the best for the new year.",
              ],
            ),
            group(
              "Elegant",
              [
                "Best wishes for the new year",
                "Have a wonderful evening and a happy, healthy year ahead.",
              ],
              [
                "A happy new year to you",
                "All the best to you and your family as the new year begins.",
              ],
              [
                "Wishing you a good start",
                "Here's to a lovely evening and an even better new year.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "Happy New Year in advance",
                "Don't drink too much tonight. Or do, it's only once a year.",
              ],
              [
                "Cheers",
                "To the old year, the new year and to us. Have a brilliant night.",
              ],
              [
                "See you next year",
                "I've waited twelve months to say that. Have fun tonight.",
              ],
            ),
            group(
              "After a hard year",
              [
                "Thinking of you",
                "It's been a hard year for you. I really hope the next one is better.",
              ],
              [
                "Sending you love tonight",
                "It's fine if you don't feel like celebrating. Call me if you'd like to talk.",
              ],
              [
                "Take care of yourself",
                "I'm wishing you strength and a much easier new year. Big hug.",
              ],
            ),
          ],
        },
        { name: "The new year", groups: newYearGroupsEn },
      ],
      closings: ["Have a great night", "With love", "See you next year", "To a good year"],
    },
  },
  newyear: {
    de: {
      topics: [{ name: "Neujahr", groups: newYearGroups }],
      closings: ["Auf ein gutes Jahr", "Von Herzen", "Bis bald"],
    },
    en: {
      topics: [{ name: "New Year", groups: newYearGroupsEn }],
      closings: ["To a good year", "With love", "See you soon"],
    },
  },
  marriage: {
    de: {
      topics: [
        {
          name: "Hochzeit",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zur Hochzeit",
                "Ich freue mich so für dich. Genieß jede Minute, heute ist dein großer Tag.",
              ],
              [
                "Herzlichen Glückwunsch zur Hochzeit",
                "Für eure gemeinsame Zukunft wünsche ich dir und deinem Lieblingsmenschen alles Glück der Welt.",
              ],
              [
                "Du heiratest",
                "Ich freue mich riesig mit dir. Feier schön und lass dich von allen hochleben.",
              ],
            ),
            group(
              "Elegant",
              [
                "Alles Gute zur Hochzeit",
                "Von Herzen wünsche ich dir eine glückliche Ehe voller Liebe und Vertrauen.",
              ],
              [
                "Die besten Wünsche zu deiner Hochzeit",
                "Mögen viele glückliche gemeinsame Jahre vor euch liegen.",
              ],
              [
                "Herzliche Glückwünsche",
                "Für deinen neuen Lebensabschnitt alles Liebe und Gute. Liebe Grüße auch an deine bessere Hälfte.",
              ],
            ),
            group(
              "Familie",
              [
                "Alles Liebe zu deinem großen Tag",
                "Ich bin so stolz auf dich und freue mich von Herzen für euch beide. Hab dich lieb.",
              ],
              [
                "Unser Schatz heiratet",
                "Ich brauche heute viele Taschentücher. Ich hab dich lieb und wünsche dir alles Glück der Welt.",
              ],
              [
                "Herzlichen Glückwunsch, ihr zwei",
                "Wie schön, dass unsere Familie größer wird. Ich freue mich mit dir und drück euch ganz fest.",
              ],
            ),
          ],
        },
      ],
      closings: ["Alles Liebe für dich", "Von Herzen", "Alles Gute"],
    },
    en: {
      topics: [
        {
          name: "Wedding",
          groups: [
            group(
              "Warm",
              [
                "Congratulations on your wedding",
                "I'm so happy for you. Enjoy every minute of your big day.",
              ],
              [
                "Congratulations",
                "Wishing you a lifetime of love and happiness. Have an amazing day.",
              ],
              [
                "You're getting married",
                "I'm so excited for you. Have the best day ever.",
              ],
            ),
            group(
              "Elegant",
              [
                "With all good wishes on your wedding day",
                "I wish you a long and happy marriage, full of love and laughter.",
              ],
              [
                "Warmest congratulations",
                "I hope you have many happy years ahead of you.",
              ],
              [
                "Best wishes for your future together",
                "All my love to you, and please give my best to your other half.",
              ],
            ),
          ],
        },
      ],
      closings: ["All my love", "Yours", "Be happy"],
    },
  },
  wedding: {
    de: {
      topics: [
        {
          name: "Hochzeitstag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Hochzeitstag",
                "Schon wieder ein Jahr. Ich freue mich mit dir und wünsche euch einen schönen Abend zu zweit.",
              ],
              [
                "Herzlichen Glückwunsch zum Hochzeitstag",
                "Auf viele weitere glückliche Jahre. Ich wünsche dir und deinem Schatz einen tollen Tag.",
              ],
              [
                "Liebe Grüße zum Hochzeitstag",
                "Ich denke heute an dich. Schön, dass ihr zwei euch habt.",
              ],
            ),
            group(
              "Romantisch",
              [
                "Alles Liebe zu unserem Hochzeitstag",
                "Ich würde dich sofort wieder heiraten. Ich liebe dich.",
              ],
              [
                "Für dich, mein Schatz",
                "Danke für jedes Jahr an deiner Seite. Du bist die Liebe meines Lebens.",
              ],
              [
                "Auf uns, mein Herz",
                "Verheiratet mit dir zu sein ist das Schönste, was es gibt. Alles Liebe zum Hochzeitstag.",
              ],
            ),
          ],
        },
      ],
      closings: ["Von Herzen", "In Liebe", "Alles Gute"],
    },
    en: {
      topics: [
        {
          name: "Wedding anniversary",
          groups: [
            group(
              "Warm",
              [
                "Happy anniversary",
                "Another year already. I'm so happy for you. Have a lovely evening together.",
              ],
              [
                "Happy wedding anniversary to you",
                "I hope you have a lovely day and many more happy years.",
              ],
              [
                "Congratulations on your anniversary",
                "It's so nice that you have each other. Have a wonderful day.",
              ],
            ),
            group(
              "Romantic",
              [
                "Happy anniversary, my love",
                "I'd marry you again tomorrow. I love you.",
              ],
              [
                "To my favourite person",
                "Thank you for every year by your side. You're the love of my life.",
              ],
              [
                "Here's to us",
                "Being married to you is the best thing there is. Happy anniversary.",
              ],
            ),
          ],
        },
      ],
      closings: ["With love", "Yours", "All the best"],
    },
  },
  anniversary: {
    de: {
      topics: [
        {
          name: "Jahrestag",
          groups: [
            ...from("Jahrestag").groups,
            anniversaryPlain,
            group(
              "Von Freunden",
              [
                "Herzlichen Glückwunsch zum Jahrestag",
                "Schön, dass ihr zwei euch gefunden habt. Ich wünsche dir einen tollen Tag.",
              ],
              [
                "Alles Liebe zu deinem Jahrestag",
                "Wie die Zeit vergeht. Mach dir mit deinem Schatz einen schönen Abend.",
              ],
              [
                "Auf euch zwei",
                "Alles Gute zum Jahrestag für dich und deinen Lieblingsmenschen.",
              ],
            ),
          ],
        },
      ],
      closings: ["In Liebe", "Von Herzen", "Dein Lieblingsmensch"],
    },
    en: {
      topics: [
        {
          name: "Anniversary",
          groups: [
            group(
              "Romantic",
              [
                "Happy anniversary, darling",
                "I'm so happy with you. Here's to us and everything still to come.",
              ],
              [
                "Another year with you",
                "And I'm already looking forward to the next one. I love you.",
              ],
              [
                "I'd choose you every time",
                "Thank you for every single day with you. Happy anniversary.",
              ],
            ),
            group(
              "From friends",
              [
                "Congratulations on your anniversary",
                "I'm so glad you found each other. Have a lovely day.",
              ],
              [
                "Happy anniversary to you",
                "Time flies. Have a great evening together.",
              ],
              [
                "Happy anniversary with love",
                "All the best to you and your favourite person.",
              ],
            ),
          ],
        },
      ],
      closings: ["With all my love", "Yours", "With love"],
    },
  },
  mothersday: {
    de: {
      topics: [
        {
          name: "Muttertag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Muttertag",
                "Danke, dass du immer für mich da bist. Ich hab dich ganz doll lieb.",
              ],
              [
                "Für die beste Mama der Welt",
                "Danke für alles, was du für mich gemacht hast und immer noch machst. Fühl dich fest gedrückt.",
              ],
              [
                "Danke, Mama",
                "Ich sage es viel zu selten: Du bist toll, und ich bin froh, dass ich dich habe.",
              ],
            ),
            some("Dankbar", ...parents[0].texts),
            some("Humorvoll", parents[1].texts[0], parents[1].texts[1], {
              headline: "Zum Muttertag",
              message:
                "Ja, ich habe eine Jacke dabei. Ja, ich habe etwas gegessen. Und ja, ich melde mich, wenn ich angekommen bin. Danke, dass du fragst.",
            }),
            grandparents,
            inLaws,
            chosenFamily,
          ],
        },
      ],
      closings: ["Hab dich lieb", "Von Herzen", "Dein Kind"],
    },
    en: {
      topics: [
        {
          name: "Mother's Day",
          groups: [
            group(
              "Warm",
              [
                "Happy Mother's Day",
                "Thank you for always being there for me. I love you so much.",
              ],
              [
                "To the best mum in the world",
                "Thank you for everything you've done for me and still do. Big hug.",
              ],
              [
                "Thank you, Mum",
                "I don't say it often enough: you're wonderful, and I'm so lucky to have you.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "Happy Mother's Day, Mum",
                "Yes, I'm eating properly. Yes, I've got a coat. Love you.",
              ],
              [
                "You put up with me",
                "That alone deserves flowers. Thank you, Mum.",
              ],
              [
                "Day off for Mum",
                "Put your feet up, I'll do the washing up. Just this once.",
              ],
            ),
            grandparentsEn,
          ],
        },
      ],
      closings: ["Love you", "With love", "Your child"],
    },
  },
  fathersday: {
    de: {
      topics: [
        {
          name: "Vatertag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Vatertag",
                "Danke, dass ich immer auf dich zählen kann. Ich hab dich lieb, Papa.",
              ],
              [
                "Für den besten Papa der Welt",
                "Danke für alles, was du für mich tust. Mach dir heute einen schönen Tag.",
              ],
              [
                "Danke, Papa",
                "Ich bin stolz, dass du mein Papa bist. Genieß deinen Tag und lass dich feiern.",
              ],
            ),
            some("Dankbar", ...parents[0].texts),
            some("Humorvoll", parents[1].texts[0], parents[1].texts[2], {
              headline: "Zum Vatertag",
              message:
                "Heute darfst du die Temperatur an der Heizung selbst bestimmen, die Route auch, und niemand sagt etwas zu deinen Witzen.",
            }),
            grandparents,
            inLaws,
            chosenFamily,
          ],
        },
      ],
      closings: ["Hab dich lieb", "Von Herzen", "Dein Kind"],
    },
    en: {
      topics: [
        {
          name: "Father's Day",
          groups: [
            group(
              "Warm",
              [
                "Happy Father's Day",
                "Thanks for always being there when I need you. Love you, Dad.",
              ],
              [
                "To the best dad in the world",
                "Thank you for everything you do for me. Have a great day.",
              ],
              [
                "Thank you, Dad",
                "I'm proud that you're my dad. Enjoy your day.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "Happy Father's Day, Dad",
                "You can fix anything, you know everything and you're always right. Well, nearly always.",
              ],
              [
                "Dad jokes welcome",
                "Just for today, I promise to laugh at all of them. Love you.",
              ],
              [
                "Have a cold one on me",
                "You've earned it, after everything I've put you through.",
              ],
            ),
            grandparentsEn,
          ],
        },
      ],
      closings: ["Love you", "With love", "Your child"],
    },
  },
  milestone: {
    de: {
      topics: [
        {
          name: "Geschafft",
          groups: [
            group(
              "Herzlich",
              [
                "Herzlichen Glückwunsch",
                "Du hast es geschafft, ich freue mich riesig für dich. Lass dich feiern.",
              ],
              [
                "Ich bin so stolz auf dich",
                "Du hast so viel dafür getan, und jetzt hat es geklappt. Genieß den Moment.",
              ],
              [
                "Darauf stoßen wir an",
                "Super gemacht. Ich freue mich mit dir und bin gespannt, was als Nächstes kommt.",
              ],
            ),
            group(
              "Elegant",
              [
                "Meinen herzlichen Glückwunsch",
                "Eine tolle Leistung. Ich gratuliere dir und wünsche dir weiterhin viel Erfolg.",
              ],
              [
                "Herzliche Gratulation",
                "Alles Gute für den neuen Abschnitt, viel Glück und Freude dabei.",
              ],
              [
                "Glückwunsch zu deinem Erfolg",
                "Ich freue mich sehr für dich und wünsche dir für die Zukunft nur das Beste.",
              ],
            ),
            milestoneHumour,
          ],
        },
        from("Prüfung & Abschluss"),
        from("Ruhestand"),
        {
          name: "Neues Zuhause",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Gute im neuen Zuhause",
                "Ich wünsche dir, dass du dich schnell wohlfühlst und viele schöne Stunden dort hast.",
              ],
              [
                "Herzlichen Glückwunsch zum Einzug",
                "Viel Glück und Freude in deinen neuen vier Wänden. Ich komme dich bald besuchen.",
              ],
              [
                "Willkommen in deinem neuen Heim",
                "Endlich geschafft. Leb dich gut ein, ich freue mich für dich.",
              ],
            ),
            some("Humorvoll", home[1].texts[1], home[1].texts[2]),
          ],
        },
        {
          name: "Geburt & Taufe",
          groups: [some("An das Kind", birth[0].texts[0]), birth[1]],
        },
      ],
      closings: ["Stolz auf dich", "Von Herzen", "Weiter so"],
    },
    en: {
      topics: [
        {
          name: "Milestone",
          groups: [
            group(
              "Warm",
              [
                "Congratulations",
                "You did it, and I'm so happy for you. Go and celebrate.",
              ],
              [
                "So proud of you",
                "You worked so hard for this. Enjoy the moment.",
              ],
              [
                "Let's drink to that",
                "Well done. I'm really pleased for you and can't wait to hear what's next.",
              ],
            ),
            group(
              "Elegant",
              [
                "Many congratulations",
                "What an achievement. I wish you every success for the future.",
              ],
              [
                "Warmest congratulations to you",
                "All the best for this new chapter.",
              ],
              [
                "Congratulations on your success",
                "I'm delighted for you and wish you all the best.",
              ],
            ),
            milestoneHumourEn,
          ],
        },
      ],
      closings: ["Proud of you", "With love", "Onwards"],
    },
  },
  nameday: {
    de: {
      topics: [
        {
          name: "Namenstag",
          groups: [
            group(
              "Herzlich",
              [
                "Alles Liebe zum Namenstag",
                "Ich denke heute an dich und wünsche dir einen richtig schönen Tag.",
              ],
              [
                "Alles Gute zum Namenstag",
                "Lass es dir heute gut gehen und gönn dir was Leckeres.",
              ],
              [
                "Herzliche Grüße zum Namenstag",
                "Schön, dass es dich gibt. Hab einen tollen Tag.",
              ],
            ),
            group(
              "Elegant",
              [
                "Die besten Wünsche zum Namenstag",
                "Glück, Gesundheit und Gottes Segen für dich.",
              ],
              [
                "Herzlichen Glückwunsch zu deinem Namenstag",
                "Für deinen Ehrentag wünsche ich dir alles Liebe und Gute.",
              ],
              [
                "Alles Gute zu deinem Ehrentag",
                "Genieß den Tag im Kreis deiner Familie. Von Herzen alles Liebe.",
              ],
            ),
            namedayFamily,
          ],
        },
      ],
      closings: ["Alles Liebe", "Von Herzen", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "Name day",
          groups: [
            group(
              "Warm",
              [
                "Happy name day",
                "Thinking of you today. I hope you have a really nice day.",
              ],
              [
                "All the best on your name day",
                "Have a great day and treat yourself to something nice.",
              ],
              [
                "Lots of love on your name day",
                "So glad to have you in my life. Enjoy your day.",
              ],
            ),
            group(
              "Elegant",
              [
                "Best wishes on your name day",
                "Health, happiness and all the best to you.",
              ],
              [
                "Warm wishes on your name day",
                "I hope you have a wonderful day with your family.",
              ],
              [
                "Congratulations on your name day",
                "Wishing you a happy day and a good year.",
              ],
            ),
          ],
        },
      ],
      closings: ["All the best", "With love", "See you soon"],
    },
  },
  custom: {
    de: {
      topics: [
        {
          name: "Ein Gruß",
          groups: [
            group(
              "Ruhig",
              [
                "Ich denke an dich",
                "Ich weiß, was heute für ein Tag ist. Fühl dich ganz fest gedrückt.",
              ],
              [
                "Ein lieber Gruß für dich",
                "Ich bin heute in Gedanken bei dir. Wenn du reden magst, ruf mich an.",
              ],
              [
                "Alles Liebe für dich heute",
                "Ich hoffe, du hast liebe Menschen um dich. Pass auf dich auf.",
              ],
            ),
            group(
              "Fröhlich",
              [
                "Herzlichen Glückwunsch",
                "Heute wird gefeiert. Ich freue mich mit dir und wünsche dir einen tollen Tag.",
              ],
              [
                "Hoch sollst du leben",
                "Alles Gute für dich, lass dich feiern und genieß den Tag.",
              ],
              [
                "Alles Gute für dich",
                "Hab einen wunderschönen Tag und ganz viel Spaß.",
              ],
            ),
          ],
        },
        from("Valentinstag"),
        only("Ostern", "Herzlich"),
        only("Mondneujahr", "Herzlich"),
        from("Dankeschön"),
        from("Gute Besserung"),
        only("Beileid", "Einfühlsam"),
      ],
      closings: ["Von Herzen", "In Gedanken bei dir", "Bis bald"],
    },
    en: {
      topics: [
        {
          name: "A note",
          groups: [
            group(
              "Quiet",
              [
                "Thinking of you",
                "I know what day it is today. Sending you a big hug.",
              ],
              [
                "A little note for you",
                "You're in my thoughts today. Call me if you'd like to talk.",
              ],
              [
                "Lots of love today",
                "I hope you have good people around you. Look after yourself.",
              ],
            ),
            group(
              "Cheerful",
              [
                "Congratulations",
                "Time to celebrate. I'm so happy for you, have a brilliant day.",
              ],
              [
                "Three cheers for you",
                "All the best. Enjoy every minute of it.",
              ],
              [
                "All the best to you",
                "Have a wonderful day and lots of fun.",
              ],
            ),
          ],
        },
      ],
      closings: ["With love", "In my thoughts", "See you soon"],
    },
  },
};
