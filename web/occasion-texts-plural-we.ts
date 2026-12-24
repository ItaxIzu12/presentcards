// Several people write to several: "wir" and "ihr". English needs that only
// for couples, as in occasion-texts-plural.ts.
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Herzlich",
  [
    "Ein gutes neues Jahr euch, von uns",
    "Wir wünschen euch Gesundheit, gute Nachrichten und Zeit füreinander. Und für uns, wenn noch etwas übrig ist.",
  ],
  [
    "Auf euer neues Jahr",
    "Mehr von dem, was euch Freude macht. Den ersten Termin mit uns dürft ihr aussuchen.",
  ],
  [
    "Ein neues Jahr mit euch",
    "Danke für das letzte. Wir freuen uns auf viele Abende, an denen wir alle zu lange sitzen bleiben.",
  ],
);

const parents = group(
  "Herzlich",
  [
    "Danke euch, von uns Kindern",
    "Ihr macht nie viele Worte um das, was ihr für uns tut. Deshalb schreiben wir es auf.",
  ],
  [
    "Heute übernehmen wir für euch",
    "Setzt euch hin und lasst euch bedienen. Tipps aus dem Sessel sind erlaubt.",
  ],
  [
    "Alles Liebe für euch, von uns",
    "Wir fragen euch immer noch gern um Rat. Manchmal machen wir es sogar so.",
  ],
);

export const pluralWeTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Alles Liebe von uns allen", "Von Herzen", "Bis ganz bald"],
    group(
      "Herzlich",
      [
        "Einen schönen Heiligabend euch, von uns",
        "Wir hoffen, bei euch sitzen alle schon am Tisch und niemand sucht mehr das Klebeband.",
      ],
      [
        "Wir denken heute Abend an euch",
        "Von unserer Runde zu eurer: eine Umarmung für jeden, der gerade in Reichweite ist.",
      ],
      [
        "Zum Heiligen Abend, von uns für euch",
        "Macht das Licht aus und die Kerzen an. Wir freuen uns, bald von euch zu hören.",
      ],
    ),
  ),
  christmas: set(
    "Weihnachten",
    ["Frohe Festtage", "Alles Liebe von uns allen", "Bis bald"],
    group(
      "Herzlich",
      [
        "Frohe Weihnachten von uns für euch",
        "Wir hoffen, ihr habt ein paar Tage, an denen niemand auf die Uhr schaut. Bis bald, bei euch oder bei uns.",
      ],
      [
        "Von Familie zu Familie",
        "Bei uns ist es laut, bei euch vermutlich auch. Habt es schön miteinander.",
      ],
      [
        "Unser Weihnachtsgruß an euch",
        "Esst gut, schlaft lange und hebt uns ein paar Plätzchen auf. Wir denken an euch.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Frohe Weihnachten von Team zu Team",
        "Danke für die gute Zusammenarbeit in diesem Jahr. Wir freuen uns auf das nächste mit euch.",
      ],
      [
        "Euch erholsame Feiertage",
        "Was offen ist, nehmen wir uns im Januar gemeinsam vor.",
      ],
      [
        "Danke euch für dieses Jahr",
        "Mit euch zu arbeiten, macht uns Freude. Genießt die freien Tage.",
      ],
    ),
  ),
  silvester: {
    topics: [
      {
        name: "Silvester",
        groups: [
          group(
            "Herzlich",
            [
              "Guten Rutsch von uns an euch",
              "Wir stoßen heute auch auf euch an. Schön, dass wir uns haben.",
            ],
            [
              "Kommt gut hinüber, wünschen wir",
              "Um zwölf schauen wir in denselben Himmel. Winkt kurz.",
            ],
            [
              "Auf euch, zum Jahresende",
              "Habt einen fröhlichen Abend und lasst euch vom Aufräumen nicht den ersten Morgen verderben.",
            ],
          ),
        ],
      },
      {
        name: "Neues Jahr",
        groups: [
          newYear,
        ],
      },
    ],
    closings: ["Feiert schön", "Alles Liebe von uns allen", "Auf ein gutes Jahr"],
  },
  newyear: set(
    "Neujahr",
    ["Auf ein gutes Jahr", "Alles Liebe von uns allen", "Bis bald"],
    newYear,
  ),
  marriage: set(
    "Hochzeit",
    ["Alles Liebe von uns allen", "Von Herzen", "Auf euch beide"],
    group(
      "Herzlich",
      [
        "Alles Liebe zu eurer Hochzeit, von uns",
        "Wir freuen uns riesig mit euch. Feiert, so lange ihr könnt, wir halten mit.",
      ],
      [
        "Für euch beide, von uns allen",
        "Auf ein Zuhause, in dem ihr beide gehört werdet und in dem immer noch zwei Stühle für Gäste stehen.",
      ],
      [
        "Ihr habt Ja gesagt, wir auch",
        "Zur Einladung, zur Torte und zum Tanzen. Alles Gute für euren gemeinsamen Weg.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Glückwunsch zur Hochzeit, von uns aus dem Team",
        "Genießt euren Tag und die Wochen danach. Wir kommen zurecht.",
      ],
      [
        "Alles Gute euch beiden von uns",
        "Wir freuen uns mit euch, und danach auf die Fotos. Feiert schön.",
      ],
      [
        "Auf das Brautpaar",
        "Unsere besten Wünsche für euch, und ein freier Tag, an dem wirklich niemand anruft.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Auf euch", "Alles Liebe von uns allen", "Von Herzen"],
    group(
      "Herzlich",
      [
        "Alles Liebe zu eurem Hochzeitstag, von uns",
        "Wieder ein gemeinsames Jahr. Wir freuen uns, dass ihr euch habt.",
      ],
      [
        "Heute feiert ihr, und wir freuen uns mit",
        "Geht essen, bestellt Nachtisch und kommt spät nach Hause. Wir finden, das gehört dazu.",
      ],
      [
        "Auf euch und eure Jahre",
        "Vieles davon habt ihr euch erarbeitet, manches weggelacht. Bleibt dabei.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Auf euch beide", "Alles Liebe von uns allen", "Von Herzen"],
    group(
      "Herzlich",
      [
        "Alles Liebe zu eurem Jahrestag, von uns",
        "Ihr zwei passt gut zusammen, das finden wir nicht erst seit heute.",
      ],
      [
        "Wir gratulieren euch beiden",
        "Macht euch einen Abend ohne Pläne. Wir melden uns erst morgen wieder.",
      ],
      [
        "Ein Jahr mehr für euch zwei",
        "Behaltet, was euch guttut. Und zum nächsten runden Jahrestag ladet ihr uns ein.",
      ],
    ),
  ),
  mothersday: set(
    "Muttertag",
    ["Wir haben euch lieb", "Von Herzen", "Eure Kinder"],
    parents,
  ),
  fathersday: set(
    "Vatertag",
    ["Wir haben euch lieb", "Von Herzen", "Eure Kinder"],
    parents,
  ),
  milestone: set(
    "Geschafft",
    ["Stolz auf euch", "Von Herzen", "Alles Liebe von uns allen"],
    group(
      "Herzlich",
      [
        "Ihr habt es geschafft, und wir freuen uns",
        "Feiert das zusammen, bevor ihr die nächste Liste anfangt.",
      ],
      [
        "Wir sind stolz auf euch",
        "So etwas gelingt nur, wenn alle mitziehen. Das habt ihr getan, und wir haben gestaunt.",
      ],
      [
        "Unseren Glückwunsch an euch",
        "Ihr hattet euch das vorgenommen, und jetzt ist es da. Erzählt uns alles.",
      ],
    ),
  ),
  nameday: set(
    "Namenstag",
    ["Alles Liebe von uns allen", "Von Herzen", "Bis bald"],
    group(
      "Herzlich",
      [
        "Alles Liebe euch zum Namenstag, von uns",
        "Eure Namen stehen heute im Kalender. Wir finden, das ist ein Stück Kuchen wert.",
      ],
      [
        "Heute feiern wir eure Namen mit",
        "Lasst es euch gut gehen, wir denken an euch.",
      ],
      [
        "Unser Gruß zu eurem Namenstag",
        "Hoffentlich habt ihr heute etwas zu lachen. Wenn nicht, ruft uns an.",
      ],
    ),
  ),
  custom: {
    topics: [
      {
        name: "Ein Gruß",
        groups: [
          group(
            "Ruhig",
            [
              "Wir denken an euch",
              "Wir wissen, welcher Tag heute ist. Ihr müsst nicht antworten, wir wollten euch nur schreiben.",
            ],
            [
              "Ein Gruß von uns an euch",
              "Wenn ihr heute Gesellschaft möchtet, kommen wir vorbei. Wenn nicht, ist das auch gut.",
            ],
            [
              "Ihr seid heute nicht allein",
              "Auch wenn wir gerade nicht bei euch sind.",
            ],
          ),
          group(
            "Fröhlich",
            [
              "Ein Tag zum Feiern für euch, finden wir",
              "Wir haben uns das Datum gemerkt und freuen uns mit euch.",
            ],
            [
              "Heute stoßen wir auf euch an",
              "Hebt uns etwas vom Kuchen auf, wir sind mehrere.",
            ],
            [
              "Euch alles Gute für heute, von uns",
              "Genießt ihn, am besten mit Kuchen und ohne auf die Uhr zu sehen.",
            ],
          ),
        ],
      },
      {
        name: "Dankeschön",
        groups: [
          group(
            "Persönlich",
            [
              "Wir danken euch",
              "Ihr habt uns sehr geholfen. Beim nächsten Mal sind wir dran.",
            ],
            [
              "Danke euch, von uns allen",
              "Ohne euch hätten wir das nicht so gut hinbekommen.",
            ],
            [
              "Das war großartig von euch, finden wir",
              "Für eure Zeit und eure Geduld mit uns möchten wir uns bedanken, am liebsten bei einem Essen.",
            ],
          ),
        ],
      },
      {
        name: "Beileid",
        groups: [
          group(
            "Einfühlsam",
            [
              "In stiller Anteilnahme für euch",
              "Uns fehlen die richtigen Worte. Wir denken an euch und an den Menschen, der jetzt fehlt.",
            ],
            [
              "Unser tiefes Mitgefühl euch allen",
              "Ihr müsst auf nichts antworten. Wenn ihr Hilfe braucht, beim Einkaufen oder beim Organisieren, genügt ein Wort.",
            ],
            [
              "Wir sind für euch da",
              "Heute und auch in den Wochen, in denen es wieder stiller wird.",
            ],
          ),
        ],
      },
    ],
    closings: ["Von Herzen", "In Gedanken bei euch", "Alles Liebe von uns allen"],
  },
};

export const pluralWeTextsEn: Partial<Record<OccasionKind, TextSet>> = {
  marriage: set(
    "Wedding",
    ["All our love to you both", "With love from us all", "To you two"],
    group(
      "Warm",
      [
        "To the two of you, from all of us",
        "We couldn't be happier for you both. Dance as long as you like, we'll keep up.",
      ],
      [
        "For you both, on your wedding day",
        "To a home where you are both heard, with two spare chairs for guests like us.",
      ],
      [
        "You said yes, and so did we",
        "To the invitation, the cake and the dancing. All the best for your life together.",
      ],
    ),
  ),
  wedding: set(
    "Wedding anniversary",
    ["To you both", "Love from us all", "Warm wishes"],
    group(
      "Warm",
      [
        "Happy anniversary to you both, from us",
        "Another year together. We're so glad you have each other.",
      ],
      [
        "Tonight belongs to you two",
        "Go out, order dessert and come home late. We think that's part of it.",
      ],
      [
        "To the pair of you",
        "Some of those years took work, some took a sense of humour. Keep both.",
      ],
    ),
  ),
  anniversary: set(
    "Anniversary",
    ["To you both", "Love from us all", "Warm wishes"],
    group(
      "Warm",
      [
        "Congratulations to you both, from us",
        "You two go well together. We didn't need a special day to notice.",
      ],
      [
        "One more year for you two",
        "Have an evening without any plans. We won't call until tomorrow.",
      ],
      [
        "To you both, with love",
        "Hold on to what does you good, and invite us to the next big one.",
      ],
    ),
  ),
};
