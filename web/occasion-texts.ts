// Text library of the occasions area: occasion → language → topic → tones.
// This file speaks as one person to one person ("ich" and "du"). Every other
// form of address has a file of its own, see occasion-library.ts.
// Birthday texts live in wishes.ts and never appear here. The rules are the
// same: plain and personal, no invented memories, no exclamation marks.
// scripts/check_wishes.py checks both files.
import { group, occasions, type Group } from "./wishes";
import type { Language, OccasionKind } from "./app/occasion-cards";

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
    "Danke für ein Jahr, in dem ich gern mit dir gearbeitet habe. Klapp den Rechner zu und lass ihn bis Januar zu.",
  ],
  [
    "Schöne Feiertage",
    "Alles, was jetzt noch offen ist, darf es bis zum neuen Jahr bleiben. Genieß die freien Tage.",
  ],
  [
    "Zum Jahresende",
    "Vielen Dank für die gute Zusammenarbeit. Ich wünsche dir und den Menschen, die dir nahestehen, ein ruhiges Fest.",
  ],
);
const christmasQuiet = group(
  "Nach einem schweren Jahr",
  [
    "Ein stiller Weihnachtsgruß",
    "Weihnachten kann schwer sein, wenn jemand oder etwas fehlt. Ich denke an dich. Wenn du nicht allein sein möchtest, ruf mich an.",
  ],
  [
    "An Weihnachten bei dir",
    "In Gedanken jedenfalls. Du musst nicht in Stimmung sein und nichts vorbereiten.",
  ],
  [
    "Ruhige Tage für dich",
    "Ich hoffe, zwischen den Feiertagen findest du etwas, das dir guttut, und wenn es nur ein Spaziergang ist.",
  ],
);
const newyearQuiet = group(
  "Nach einem schweren Jahr",
  [
    "Auf ein leichteres Jahr",
    "Das alte hat dir viel abverlangt. Ich hoffe, das neue geht sanfter mit dir um, und ich bin da, wenn du mich brauchst.",
  ],
  [
    "Ein leiser Neujahrsgruß",
    "Keine Vorsätze, keine großen Pläne. Ich wünsche dir für den Anfang nur ein paar gute Tage hintereinander.",
  ],
  [
    "Schritt für Schritt",
    "Ein neuer Kalender macht nicht alles neu. Aber du gehst nicht allein hinein.",
  ],
);
const newyearTeam = group(
  "Kollegial",
  [
    "Ein gutes neues Jahr",
    "Auf spannende Aufgaben, kurze Besprechungen und genug Urlaub. Ich freue mich darauf, weiter mit dir zu arbeiten.",
  ],
  [
    "Einen ruhigen Start in den Januar",
    "Das Postfach wartet, der Kaffee auch. Lass es im neuen Jahr langsam angehen.",
  ],
  [
    "Auf ein weiteres Jahr",
    "Danke für die gute Zusammenarbeit in den letzten Monaten. Für die nächsten zwölf wünsche ich dir Gesundheit und ruhige Freitage.",
  ],
);
const grandparents = group(
  "Großeltern",
  [
    "Auch für dich ist heute",
    "Du hast schon die nächste Generation mit großgezogen und tust so, als wäre das nichts. Danke dafür.",
  ],
  [
    "Für dich, von deinem Enkelkind",
    "Bei dir darf ich so lange sitzen bleiben, wie ich will. Hab einen schönen Tag.",
  ],
  [
    "Ein Gruß an dich",
    "Ich denke heute an dich und freue mich auf den nächsten Besuch. Den Kuchen bringe diesmal ich mit.",
  ],
);
const chosenFamily = group(
  "Wie ein Elternteil",
  [
    "Weil du da bist",
    "Du müsstest dich nicht um mich kümmern, und du tust es trotzdem. Deshalb bekommst du heute auch eine Karte.",
  ],
  [
    "Danke, dass du mich aufgenommen hast",
    "In deiner Familie fühle ich mich willkommen. Das liegt vor allem an dir.",
  ],
  [
    "Heute auch für dich",
    "Familie ist, wer nachfragt, ob man gut angekommen ist. Danke, dass du das tust.",
  ],
);
const christmasTeamEn = group(
  "For colleagues",
  [
    "Happy holidays from the team",
    "Thank you for a year I've enjoyed working with you. Close the laptop and leave it closed until January.",
  ],
  [
    "Enjoy the break",
    "Whatever is still open can stay open until the new year. Have a restful few days.",
  ],
  [
    "At the end of the year",
    "Thank you for working together so well. I wish you and the people close to you a peaceful holiday.",
  ],
);
const christmasQuietEn = group(
  "After a hard year",
  [
    "A quiet Christmas note",
    "Christmas can be hard when someone or something is missing. I'm thinking of you. If you'd rather not be alone, call me.",
  ],
  [
    "With you this Christmas",
    "In my thoughts, at least. You don't have to be in the mood or prepare anything.",
  ],
  [
    "Gentle days to you",
    "I hope you find something in these days that does you good, even if it's only a walk.",
  ],
);
const newyearQuietEn = group(
  "After a hard year",
  [
    "To an easier year",
    "The old one asked a lot of you. I hope the new one is kinder, and I'm here when you need me.",
  ],
  [
    "A quiet New Year's note",
    "No resolutions, no big plans. Just a few good days in a row, to begin with.",
  ],
  [
    "One step at a time",
    "A new calendar doesn't make everything new. But you're not walking into it alone.",
  ],
);
const grandparentsEn = group(
  "For grandparents",
  [
    "Today is for you too",
    "You helped raise the next generation as well, and you act as if it were nothing. Thank you.",
  ],
  [
    "From your grandchild",
    "At your place I can stay at the table as long as I like. Have a lovely day.",
  ],
  [
    "A note for you",
    "I'm thinking of you today and looking forward to my next visit. This time I'll bring the cake.",
  ],
);

const christmasLove = group(
  "Partnerschaft",
  [
    "Frohe Weihnachten, mein Herz",
    "Das Schönste an den Feiertagen ist, dass du nicht wegmusst. Lass uns lange liegen bleiben.",
  ],
  [
    "Für dich unterm Baum",
    "Ich habe lange überlegt, was ich dir schenke. Diese Karte ist der ehrliche Teil: Ich liebe dich.",
  ],
  [
    "Weihnachten mit dir",
    "Von mir aus darf es regnen, der Braten zu dunkel werden und der Baum schief stehen. Hauptsache, wir sind zu zweit.",
  ],
);

const christmasPlain = group(
  "Schlicht",
  [
    "Frohe Weihnachten für dich",
    "Ruhige Tage, gutes Essen, und niemand hetzt dich.",
  ],
  [
    "Ein kurzer Gruß zum Fest",
    "Ich denke an dich. Komm gut durch die Feiertage.",
  ],
  [
    "Gesegnete Weihnachten",
    "Ich wünsche dir Frieden in diesen Tagen und Menschen, die bei dir sind.",
  ],
);

const newyearLove = group(
  "Partnerschaft",
  [
    "Noch ein Jahr mit dir",
    "Ich habe nur einen Wunsch für das neue Jahr, und der steht wahrscheinlich gerade in der Küche.",
  ],
  [
    "Um Mitternacht und danach",
    "Der erste Mensch, dem ich ein gutes neues Jahr wünsche, bist du. Der letzte heute Abend auch.",
  ],
  [
    "Auf unser Jahr",
    "Lass uns etwas planen, auf das wir uns bis zum Sommer freuen können. Und ein paar Wochenenden, an denen wir gar nichts planen.",
  ],
);

const newyearElegant = group(
  "Elegant",
  [
    "Zum Jahreswechsel",
    "Auf zwölf Monate mit guten Nachrichten, verlässlichen Menschen und genug Zeit für beides.",
  ],
  [
    "Mit den besten Wünschen für das neue Jahr",
    "Ich bin dankbar für das, was wir in den letzten zwölf Monaten geteilt haben, und freue mich auf die nächsten.",
  ],
  [
    "Für ein gutes Jahr",
    "Gesundheit zuerst. Alles Weitere darf sich in Ruhe ergeben.",
  ],
);

const anniversaryPlain = group(
  "Schlicht",
  ["Unser Tag", "Ich habe daran gedacht. Und an dich sowieso."],
  [
    "Alles Liebe zum Jahrestag",
    "Ich bin gern mit dir zusammen. Heute genauso wie am Anfang.",
  ],
  ["Für dich", "Auf uns, ohne viele Worte. Du weißt schon."],
);

const inLaws = group(
  "Schwiegereltern",
  [
    "Heute auch an dich",
    "Du hast mich aufgenommen, ohne lange zu fragen. Danke für deine Herzlichkeit.",
  ],
  [
    "Ein Dankeschön von mir",
    "Den Menschen, mit dem ich lebe, hast du großgezogen. Das ist dir gut gelungen.",
  ],
  [
    "Alles Liebe für dich",
    "Ich bin nicht dein Kind, aber ich habe dich gern in meinem Leben. Hab einen schönen Tag.",
  ],
);

const milestoneHumour = group(
  "Mit Humor",
  [
    "Na also",
    "Ich habe nie gezweifelt. Gut, einmal kurz, aber da hattest du selbst Zweifel.",
  ],
  [
    "Applaus für dich",
    "Stell dir hier bitte eine Blaskapelle vor. Für eine echte hat das Budget nicht gereicht.",
  ],
  [
    "Das wäre geschafft",
    "Du darfst jetzt mindestens eine Woche lang bei jeder Gelegenheit davon erzählen. Ich höre bei jeder zu.",
  ],
);

const namedayFamily = group(
  "Familie",
  [
    "Alles Gute zu deinem Namenstag",
    "Ein kleiner Anlass, dir zu schreiben, dass ich dich lieb habe. Lass es dir gut gehen.",
  ],
  [
    "Ein Gruß zum Namenstag",
    "Du trägst einen schönen Namen, und er passt zu dir. Hab einen guten Tag.",
  ],
  [
    "Heute feiern wir deinen Namen",
    "Mit Kaffee, Kuchen oder nur mit dieser Karte. Ich drücke dich.",
  ],
);

const christmasLoveEn = group(
  "For your partner",
  [
    "Merry Christmas, my love",
    "The best thing about the holidays is that you don't have to leave. Let's sleep in.",
  ],
  [
    "Under the tree, for you",
    "I thought for a long time about what to give you. This card is the honest part: I love you.",
  ],
  [
    "Christmas with you",
    "It can rain, the roast can burn and the tree can lean. I'll be happy as long as it's the two of us.",
  ],
);

const christmasPlainEn = group(
  "Short and simple",
  ["Merry Christmas to you", "Quiet days, good food and nobody rushing you."],
  [
    "A short note for Christmas",
    "I'm thinking of you. Take good care of yourself.",
  ],
  [
    "Peace at Christmas",
    "I hope you have people around you, and a little calm.",
  ],
);

const newyearElegantEn = group(
  "Elegant",
  [
    "At the turn of the year",
    "To twelve months of good news, people you can rely on, and enough time for both.",
  ],
  [
    "With best wishes for the new year",
    "I'm grateful for what we shared these past twelve months, and I look forward to the next ones.",
  ],
  ["To a good year", "Good health first. Everything else can take its time."],
);

const milestoneHumourEn = group(
  "Light-hearted",
  [
    "Well, there you go",
    "I never doubted you. Fine, once, but you were doubting yourself at the time.",
  ],
  [
    "A round of applause",
    "Please imagine a brass band here. The budget didn't stretch to a real one.",
  ],
  [
    "That's that done",
    "You may now bring it up at every opportunity for at least a week. I'll listen every time.",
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
        "I hope the new year leaves you more time for the things that usually get squeezed out. I'd be glad to share some of it with you.",
      ],
      [
        "Here's to your year",
        "Nobody knows what the next twelve months will bring. I'm looking forward to hearing about them from you.",
      ],
      [
        "A good start to you",
        "More of what you enjoy, less of what just has to get done. That's what I wish you for the new year.",
      ],
    ),
    group(
      "Light-hearted",
      [
        "My one resolution",
        "To have dinner with you more often. I finally picked one I can keep.",
      ],
      [
        "New calendar, same friends",
        "Mine is still empty, so choose a weekend before the dentist does.",
      ],
      [
        "Twelve fresh months",
        "May your free weekends outnumber your good intentions. I have an idea for the first one.",
      ],
    ),
    newyearElegantEn,
    newyearQuietEn,
];

export const occasionTexts: Record<OccasionKind, Record<Language, TextSet>> = {
  holyeve: {
    de: {
      topics: [
        {
          name: "Heiligabend",
          groups: [
            group(
              "Herzlich",
              [
                "Einen schönen Heiligabend",
                "Ich hoffe, bei dir brennt ein Licht, es riecht nach etwas Gutem und niemand schaut mehr auf die Uhr.",
              ],
              [
                "Heute Abend denke ich an dich",
                "Wo auch immer du gerade sitzt: Ich schicke dir eine Umarmung und freue mich, bald von dir zu hören.",
              ],
              [
                "Für dich zum Heiligen Abend",
                "Der Einkauf ist erledigt oder eben nicht. Ab jetzt zählt nur noch, wer bei dir am Tisch sitzt.",
              ],
            ),
            group(
              "Elegant",
              [
                "Zum Heiligen Abend",
                "Möge es heute Abend still werden, sobald die Kerzen brennen. Ich wünsche dir Stunden, an die du gern zurückdenkst.",
              ],
              [
                "Mit herzlichen Grüßen zum Heiligabend",
                "Danke für deine Freundschaft in diesem Jahr. Dir und allen, die heute bei dir sind, einen friedlichen Abend.",
              ],
              [
                "Ein Licht für dich",
                "An diesem Abend gehen meine Gedanken zu den Menschen, die mir nahe sind. Eine Kerze brennt auch für dich.",
              ],
            ),
            group(
              "Humorvoll",
              [
                "Die Geschenke sind verpackt",
                "Bei meinen sieht man, dass ich es selbst gemacht habe. Dir einen Abend mit weniger Klebeband.",
              ],
              [
                "Kurzer Gruß vor der Bescherung",
                "Falls Socken dabei sind: überrascht schauen, danke sagen, anziehen. Hab einen schönen Abend.",
              ],
              [
                "Kartoffelsalat oder Gans",
                "Was auch immer bei dir auf den Tisch kommt, nimm dir zweimal. Heute zählt niemand mit.",
              ],
            ),
            group(
              "Partnerschaft",
              [
                "Mein schönstes Geschenk",
                "Du sitzt heute Abend neben mir, mehr steht nicht auf meinem Wunschzettel.",
              ],
              [
                "Heiligabend mit dir",
                "Lass uns das Licht ausmachen, nur die Kerzen brennen lassen und nirgendwo mehr hinmüssen.",
              ],
              [
                "Für dich, bevor es klingelt",
                "Bevor heute alle etwas von uns wollen: Ich liebe dich. Den Rest sage ich dir nachher.",
              ],
            ),
            group(
              "Aus der Ferne",
              [
                "Heute wäre ich gern bei dir",
                "Stell mir in Gedanken einen Teller hin. Ich rufe später an und möchte wissen, wie dein Abend war.",
              ],
              [
                "Ein Gruß an deinen Tisch",
                "Ich bin heute woanders und denke trotzdem an dich. Trink ein Glas für mich mit.",
              ],
              [
                "Ein Gruß über die Entfernung",
                "Heute liegen ein paar Kilometer zu viel zwischen uns. Das holen wir nach, sobald du Zeit hast.",
              ],
            ),
            group(
              "Nach einem schweren Jahr",
              [
                "Ein stiller Gruß zum Heiligen Abend",
                "Dieser Abend kann wehtun, wenn ein Platz leer bleibt. Ich denke an dich und bin erreichbar, auch spät.",
              ],
              [
                "Du musst heute nichts",
                "Kein Baum, kein Festessen, keine gute Laune. Mach es dir so, wie es für dich geht.",
              ],
              [
                "Heute Abend bei dir",
                "In Gedanken sitze ich neben dir. Wenn du reden magst oder zusammen schweigen, ruf an.",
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
                "A lovely Christmas Eve to you",
                "I hope there's a candle burning, something good in the oven and no reason left to look at the clock.",
              ],
              [
                "Thinking of you tonight",
                "Wherever you're sitting this evening, I'm sending you a hug and hoping to hear from you soon.",
              ],
              [
                "For you on Christmas Eve",
                "The shopping is done, or it isn't. From now on it only matters who is at your table.",
              ],
            ),
            group(
              "Elegant",
              [
                "On this quiet evening",
                "May the house grow still once the candles are lit. I wish you hours you'll be glad to remember.",
              ],
              [
                "With warm wishes for Christmas Eve",
                "Thank you for your friendship this year. A peaceful evening to you and everyone with you.",
              ],
              [
                "A light for you",
                "Tonight my thoughts go to the people I'm close to. One of these candles is for you.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "The presents are wrapped",
                "You can tell I did mine myself. Here's to an evening with less sticky tape.",
              ],
              [
                "A quick note before the unwrapping",
                "If it's socks, look surprised, say thank you and put them on. Have a lovely evening.",
              ],
              [
                "Second helpings allowed",
                "Whatever is on the table tonight, take some more. Nobody is counting.",
              ],
            ),
            group(
              "After a hard year",
              [
                "A quiet note for Christmas Eve",
                "This evening can hurt when a chair stays empty. I'm thinking of you, and you can call me, even late.",
              ],
              [
                "Nothing is expected of you tonight",
                "No tree, no big dinner, no good mood required. Do the evening your way.",
              ],
              [
                "With you this evening",
                "In my thoughts I'm right next to you. If you'd like to talk, or just not be alone, call me.",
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
                "Merry Christmas",
                "I hope the next few days are slow ones, with good food, someone to laugh with and nothing on the list that can't wait.",
              ],
              [
                "Thinking of you this Christmas",
                "When you sit down to eat together, picture me at the table for a minute. I'd love to hear how your year has been.",
              ],
              [
                "A Christmas note for you",
                "I hope there's a comfortable chair, a second helping and no reason to get up early.",
              ],
            ),
            group(
              "Elegant",
              [
                "Season's greetings",
                "Wishing you quiet hours, warm light and the company of people you're glad to see. Thank you for being part of my year.",
              ],
              [
                "With warm wishes for Christmas",
                "As the year comes to an end, I think of the people who made it better. You are one of them.",
              ],
              [
                "Peace and rest this Christmas",
                "I hope these days bring you some calm, and that the new year begins gently for you.",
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
                "Hab heute Abend Menschen um dich, die du magst, und genug zu essen bis Mitternacht. Wir hören uns im neuen Jahr.",
              ],
              [
                "Auf den letzten Abend im Jahr",
                "Ich stoße heute auch auf dich an. Schön, dass es dich in meinem Jahr gab.",
              ],
              [
                "Komm gut hinüber",
                "Was dieses Jahr gut war, nimm mit. Den Rest darfst du heute Nacht stehen lassen.",
              ],
            ),
            group(
              "Elegant",
              [
                "Ein Glas auf dich",
                "Zum Ausklang des Jahres danke ich dir für gute Gespräche und deine Verlässlichkeit. Auf einen schönen Abend.",
              ],
              [
                "Die letzten Stunden des Jahres",
                "Mögen sie dir leicht werden, in guter Gesellschaft und mit einem Blick in den Himmel um zwölf.",
              ],
              [
                "Zum Jahresausklang",
                "Ein Jahr geht zu Ende, und ich bin froh, dass wir uns kennen. Hab einen festlichen Abend.",
              ],
            ),
            group(
              "Humorvoll",
              [
                "Zehn, neun, acht",
                "Den Rest zählst du heute Nacht selbst. Ich verlasse mich darauf, dass du wach bleibst.",
              ],
              [
                "Letzte Warnung vor dem neuen Jahr",
                "Gute Vorsätze gelten erst ab morgen. Der Nachtisch heute zählt noch zum alten Jahr.",
              ],
              [
                "Raclette mit Aussicht",
                "Möge dein Pfännchen immer gut gefüllt sein und der Nachbar mit den Raketen gut zielen.",
              ],
            ),
            group(
              "Partnerschaft",
              [
                "Um zwölf gehörst du mir",
                "Egal, wo wir feiern und wer alles da ist. Den ersten Kuss im neuen Jahr habe ich schon verplant.",
              ],
              [
                "Der letzte Abend mit dir in diesem Jahr",
                "Der nächste ist zum Glück schon morgen. Ich liebe dich.",
              ],
              [
                "Tanzt du mit mir hinein",
                "Von mir aus im Wohnzimmer, auf Socken und zu viel zu lauter Musik.",
              ],
            ),
            group(
              "Kollegial",
              [
                "Feierabend für dieses Jahr",
                "Danke für die gute Zusammenarbeit. Komm gut ins neue Jahr, wir sehen uns ausgeschlafen wieder.",
              ],
              [
                "Das Jahr ist abgehakt",
                "Was heute noch offen ist, läuft bis Januar nicht weg. Hab einen schönen Silvesterabend.",
              ],
              [
                "Guten Rutsch aus dem Team",
                "Auf ruhige Feiertage bis zum Schluss und einen Start ohne volles Postfach.",
              ],
            ),
            group(
              "Nach einem schweren Jahr",
              [
                "Dieses Jahr darf jetzt gehen",
                "Es war viel. Du musst heute nicht feiern und um Mitternacht auch nicht mehr wach sein.",
              ],
              [
                "Ein leiser Gruß an Silvester",
                "Wenn es draußen laut wird, denke ich an dich. Ruf an, wenn du Gesellschaft möchtest.",
              ],
              [
                "Du hast es bis hierher geschafft",
                "Das ist für dieses Jahr genug. Ich gehe mit dir ins nächste.",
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
                "Here's to tonight",
                "I hope you spend it with people you like and enough food to last until midnight. Talk to you next year.",
              ],
              [
                "To the last evening of the year",
                "I'm raising a glass to you as well. I'm glad you were part of my year.",
              ],
              [
                "See you on the other side",
                "Take along whatever was good about this year. The rest can stay behind tonight.",
              ],
            ),
            group(
              "Elegant",
              [
                "A glass to you",
                "As the year draws to a close, thank you for good conversations and for being someone I can count on.",
              ],
              [
                "The last hours of the year",
                "May they be easy ones, in good company, with a look up at the sky at twelve.",
              ],
              [
                "As the year ends",
                "I'm glad we know each other. Have a wonderful evening and a gentle start tomorrow.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "Ten, nine, eight",
                "You'll have to count the rest yourself tonight. I'm relying on you to stay awake.",
              ],
              [
                "Final call for this year",
                "Resolutions don't start until tomorrow. Tonight's dessert still belongs to the old year.",
              ],
              [
                "Staying up late on purpose",
                "If you're asleep by eleven, I won't tell anyone. The year will manage the last hour alone.",
              ],
            ),
            group(
              "After a hard year",
              [
                "This year may go now",
                "It was a lot. You don't have to celebrate tonight, or still be awake at midnight.",
              ],
              [
                "A quiet note on New Year's Eve",
                "When it gets loud outside, I'll be thinking of you. Call me if you'd like some company.",
              ],
              [
                "You made it this far",
                "That's enough for one year. I'll walk into the next one with you.",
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
                "Alles Liebe zu deiner Hochzeit",
                "Heute dreht sich alles um euch zwei, und ich freue mich besonders für dich. Genieß den Tag, das Planen ist vorbei.",
              ],
              [
                "Für dich, an diesem Tag",
                "Falls dir zwischendurch alles zu viel wird: tief durchatmen, etwas essen, weitertanzen. Ich drücke dich.",
              ],
              [
                "Ich freue mich für dich",
                "Du heiratest den Menschen, mit dem du am liebsten zusammen bist. Mehr kann ich dir gar nicht wünschen.",
              ],
            ),
            group(
              "Elegant",
              [
                "Zu deiner Hochzeit",
                "Auf ein Zuhause, in dem du gehört wirst, und auf jemanden, der auch nach vielen Jahren noch neugierig auf dich ist.",
              ],
              [
                "Zur Hochzeit alles Gute",
                "Ich wünsche dir für diesen Weg Geduld an den schweren Tagen und Leichtigkeit an allen anderen.",
              ],
              [
                "Mit herzlichen Glückwünschen",
                "Du hast dich entschieden, und ich gratuliere dir von Herzen. Grüß bitte auch den Menschen an deiner Seite von mir.",
              ],
            ),
            group(
              "Familie",
              [
                "An deinem Hochzeitstag, von der Familie",
                "Ich habe mir für dich immer jemanden gewünscht, bei dem du zu Hause bist. Schön, dass du diesen Menschen gefunden hast.",
              ],
              [
                "Du heiratest",
                "Ich übe seit Wochen, heute nicht zu weinen. Es sieht nicht gut aus. Ich hab dich lieb.",
              ],
              [
                "Unsere Familie wird größer",
                "Du bringst heute jemanden mit, der ab jetzt dazugehört. Ich freue mich auf euch beide am Tisch.",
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
                "I'm so happy for you",
                "The planning is over, so enjoy the day. You're marrying the person you most like being with, and that makes me very glad.",
              ],
              [
                "On your big day",
                "If it all gets a bit much, breathe, eat something, and go back to dancing. I'm thinking of you.",
              ],
              [
                "To someone who feels like home",
                "I always hoped you would find someone who feels like home. I'm so glad you did.",
              ],
            ),
            group(
              "Elegant",
              [
                "Congratulations on your wedding",
                "To a home where you are heard, and to someone who stays curious about you for many years to come.",
              ],
              [
                "With my warmest congratulations",
                "Patience for the hard days, lightness for all the others. That's what I hope this marriage brings you.",
              ],
              [
                "My best wishes for your marriage",
                "I couldn't be happier for you. Please give my regards to the person at your side.",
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
                "Alles Liebe zu deinem Hochzeitstag",
                "Ein weiteres gemeinsames Jahr, und ich freue mich mit dir darüber. Macht euch heute einen schönen Abend.",
              ],
              [
                "Heute vor ein paar Jahren",
                "Du hast damals Ja gesagt, und ich hoffe, du bist heute noch genauso froh darüber.",
              ],
              [
                "Ein Gruß zum Hochzeitstag",
                "Nimm dir heute Zeit für den Menschen, den du geheiratet hast. Alles andere hat bis morgen Pause.",
              ],
            ),
            group(
              "Romantisch",
              [
                "Ich würde wieder Ja sagen",
                "Heute, morgen und an jedem Tag, an dem du mich fragst.",
              ],
              [
                "Für dich, zu unserem Tag",
                "Mit dir ist aus vielen kleinen Tagen ein gemeinsames Leben geworden. Ich bin froh, dass es deins und meins ist.",
              ],
              [
                "Noch immer du",
                "Wenn die Tür aufgeht und du nach Hause kommst, freue ich mich. Daran hat sich nichts geändert.",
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
                "Happy anniversary to you",
                "Another year, and I'm just as happy for you as on the day itself. Have a lovely evening together.",
              ],
              [
                "On your wedding anniversary",
                "Take today off from everything that can wait, and spend it with the person you married.",
              ],
              [
                "Still a good decision",
                "You said yes back then. I hope you're every bit as glad about it today.",
              ],
            ),
            group(
              "Romantic",
              [
                "I'd say yes again",
                "Today, tomorrow and on any day you ask me.",
              ],
              [
                "For you, on our day",
                "A lot of small days with you have turned into a life. I'm happy that it's ours.",
              ],
              [
                "Still you",
                "I'm glad every time the door opens and you're home. That hasn't changed.",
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
                "Alles Liebe zu deinem Jahrestag",
                "Ich freue mich, dass du jemanden hast, mit dem dir auch der Alltag gefällt. Macht euch heute einen schönen Tag.",
              ],
              [
                "Heute ist euer Datum",
                "Falls du es vergessen hast: Dafür schreibe ich dir. Noch ist Zeit für Blumen.",
              ],
              [
                "Ein Jahr mehr zu zweit",
                "Auf jeden Abend, an dem du gern nach Hause kommst. Ich wünsche dir noch viele davon.",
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
                "Another year with you",
                "I still want to tell you first when something happens, the big things and the silly ones.",
              ],
              [
                "To us",
                "Whatever we end up doing today, I'm happy as long as you're there.",
              ],
              [
                "Happy anniversary, love",
                "You make ordinary evenings the part of the day I look forward to.",
              ],
            ),
            group(
              "From friends",
              [
                "A note for your anniversary",
                "I'm glad you have someone who makes everyday life better. Have a lovely day together.",
              ],
              [
                "In case you forgot",
                "Today is the day. There's still time to buy flowers.",
              ],
              [
                "One more year together",
                "To every evening you look forward to going home. I hope there are many more.",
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
                "Heute sollst du dich um nichts kümmern müssen. Sag mir, worauf du Lust hast, und lass mich den Rest machen.",
              ],
              [
                "Danke, Mama",
                "Für alles, was du getan hast, ohne ein Wort darüber zu verlieren. Ich habe mehr davon bemerkt, als du denkst.",
              ],
              [
                "Für dich, Mama",
                "Dein Rat ist mir wichtig, auch wenn ich ihn nicht immer gleich befolge. Schön, dass ich dich fragen kann.",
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
                "You shouldn't have to look after anything today. Tell me what you feel like doing and leave the rest to me.",
              ],
              [
                "Thank you, Mum",
                "For everything you did without ever mentioning it. I noticed more than you think.",
              ],
              [
                "For you, Mum",
                "I value your advice, even when it takes me a while to follow it. I'm glad I can always ask you.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "On Mother's Day",
                "Yes, I have a jacket. Yes, I've eaten. And yes, I'll text you when I get there. Thank you for asking.",
              ],
              [
                "To the head of the kitchen",
                "I'm cooking today. You may sit down, and you may have opinions.",
              ],
              [
                "You said you don't need anything",
                "So you're getting my time, and cake.",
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
                "Ich hoffe, du hast heute Zeit für das, was du am liebsten machst. Und wenn du magst, Gesellschaft dabei.",
              ],
              [
                "Danke, Papa",
                "Du machst nicht viele Worte um das, was du für andere tust. Deshalb sage ich es heute: Ich sehe es, und ich bin dir dankbar.",
              ],
              [
                "Für dich, Papa",
                "Wenn ich nicht weiterweiß, überlege ich, was du dazu sagen würdest. Das hilft erstaunlich oft.",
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
                "I hope you get to do your favourite thing today. And if you'd like company, I'm in.",
              ],
              [
                "Thank you, Dad",
                "You never make much of what you do for other people. So I'll say it today: I see it, and I'm grateful.",
              ],
              [
                "For you, Dad",
                "When I'm stuck, I try to think what you would say. It helps surprisingly often.",
              ],
            ),
            group(
              "Light-hearted",
              [
                "On Father's Day",
                "Today you're in charge of the thermostat and the route, and nobody will say a word about your jokes.",
              ],
              [
                "About all that advice",
                "You were right more often than I admitted. Please don't quote me on it.",
              ],
              [
                "For the family engineer",
                "Whatever is broken can stay broken until tomorrow. Sit down.",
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
                "Du hast es geschafft",
                "Ich freue mich riesig mit dir. Feier das heute, bevor du dir das nächste Ziel suchst.",
              ],
              [
                "Ein großer Tag für dich",
                "Dahinter steckt mehr Arbeit, als die meisten sehen. Sei heute ruhig stolz auf dich, ich bin es auch.",
              ],
              [
                "Darauf stoßen wir an",
                "Du hattest dir das vorgenommen, und jetzt ist es da. Erzähl mir alles, wenn du wieder Luft hast.",
              ],
            ),
            group(
              "Elegant",
              [
                "Herzlichen Glückwunsch",
                "Zu dem, was du erreicht hast, und zu der Ausdauer, die es gebraucht hat.",
              ],
              [
                "Zu diesem besonderen Tag",
                "Du kannst jetzt einen Haken dahinter machen. Lass dir Zeit, bevor du die nächste Liste anfängst.",
              ],
              [
                "Mit Respekt und Freude",
                "Ich gratuliere dir herzlich und bin gespannt, wohin dich dein Weg von hier aus führt.",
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
                "Hoffentlich findest du schnell deinen Lieblingsplatz. Und bald sitzt dort der erste Besuch mit einer Tasse Kaffee.",
              ],
              [
                "Auf deine neuen vier Wände",
                "Ich hoffe, die Kartons sind bald ausgepackt und du schläfst gut in der neuen Umgebung. Zur Einweihung bringe ich Brot und Salz mit.",
              ],
              [
                "Komm gut an",
                "Neue Wege, neue Geräusche, ein neuer Lichtschalter neben der Tür. Lass dir Zeit, bis es sich nach dir anfühlt.",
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
                "You did it",
                "I'm so happy for you. Celebrate this one before you go looking for the next.",
              ],
              [
                "A big day for you",
                "There's more work behind this than most people will ever see. Be proud today. I am.",
              ],
              [
                "This calls for a toast",
                "You set your mind on it, and here it is. Tell me everything once you've caught your breath.",
              ],
            ),
            group(
              "Elegant",
              [
                "Congratulations",
                "On what you have achieved, and on the patience it took to get here.",
              ],
              [
                "On this special day",
                "You can tick this one off now. Take your time before you start the next list.",
              ],
              [
                "With great respect",
                "My warmest congratulations. I look forward to seeing where you go from here.",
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
                "Dein Name steht heute im Kalender, und ich nehme das gern als Anlass, dir zu schreiben. Hab einen schönen Tag.",
              ],
              [
                "Heute ist dein Tag",
                "Ein kleiner Gruß zu deinem Namenstag. Gönn dir etwas Gutes, am besten mit Sahne.",
              ],
              [
                "Ich denke an dich",
                "Zum Namenstag wünsche ich dir einen Tag, an dem dich jemand zum Lachen bringt.",
              ],
            ),
            group(
              "Elegant",
              [
                "Zum Namenstag alles Gute",
                "Ich wünsche dir einen Tag in angenehmer Gesellschaft und ein wenig Zeit nur für dich.",
              ],
              [
                "Herzliche Grüße zum Namenstag",
                "Möge dir der heutige Tag etwas Schönes bringen, mit dem du nicht gerechnet hast.",
              ],
              [
                "Zu deinem Ehrentag",
                "Ich mag deinen Namen, und noch lieber mag ich die Person, die dazugehört. Alles Gute für dich.",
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
                "Your name is in the calendar today, which is a good excuse to write to you. Have a lovely day.",
              ],
              [
                "Today is your day",
                "A small note for your name day. Treat yourself to something good.",
              ],
              [
                "Thinking of you today",
                "I hope someone makes you laugh on your name day.",
              ],
            ),
            group(
              "Elegant",
              [
                "Best wishes on your name day",
                "May you spend it in good company, with a little time just for yourself.",
              ],
              [
                "Warm greetings on your name day",
                "I hope today brings you something nice that you didn't see coming.",
              ],
              [
                "To you, on your name day",
                "I've always liked your name, and the person it belongs to even more. All the best to you.",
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
                "Ich weiß, welcher Tag heute ist. Du musst nicht antworten, ich wollte dir nur schreiben.",
              ],
              [
                "Ein Gruß für dich",
                "Heute bin ich in Gedanken bei dir. Wenn du reden möchtest, ruf mich an.",
              ],
              [
                "An diesem Tag",
                "Ich hoffe, du hast heute Menschen um dich, die dir guttun.",
              ],
            ),
            group(
              "Fröhlich",
              [
                "Ein Tag zum Feiern",
                "Ich habe mir das Datum gemerkt und freue mich mit dir. Mach dir einen schönen Tag.",
              ],
              [
                "Heute wird angestoßen",
                "Auf dich und auf diesen Tag. Heb mir ein Stück Kuchen auf.",
              ],
              [
                "Alles Gute für heute",
                "Ich wünsche dir einen Tag, an den du gern zurückdenkst.",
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
                "I'm thinking of you",
                "I know what day it is. You don't have to reply, I just wanted to write.",
              ],
              [
                "A note for you",
                "You're on my mind today. If you feel like talking, call me.",
              ],
              [
                "On this day",
                "I hope you have people around you who do you good.",
              ],
            ),
            group(
              "Cheerful",
              [
                "A day to celebrate",
                "I made a note of the date, and I'm happy for you. Have a wonderful day.",
              ],
              [
                "Here's to today",
                "To you, and to this day. Save me a slice of cake.",
              ],
              [
                "All the best for today",
                "I hope it's one you'll enjoy looking back on.",
              ],
            ),
          ],
        },
      ],
      closings: ["With love", "In my thoughts", "See you soon"],
    },
  },
};
