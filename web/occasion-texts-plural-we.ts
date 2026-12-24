// Several people write to several: "wir" and "ihr". English needs that only
// for couples, as in occasion-texts-plural.ts.
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Herzlich",
  [
    "Frohes neues Jahr euch von uns",
    "Wir wünschen euch Gesundheit, Glück und ganz viele schöne Momente. Hoffentlich sehen wir uns bald.",
  ],
  [
    "Ein gutes neues Jahr, ihr Lieben",
    "Alles Liebe für euch alle. Bleibt gesund, wir denken an euch.",
  ],
  [
    "Alles Gute fürs neue Jahr von uns",
    "Kommt gut rein. Wir freuen uns, wenn wir bald zusammen anstoßen.",
  ],
);

const parents = group(
  "Herzlich",
  [
    "Alles Liebe von uns für euch",
    "Danke, dass ihr immer für uns da seid. Wir haben euch ganz doll lieb.",
  ],
  [
    "Ihr seid die besten Eltern",
    "Danke für alles, was ihr für uns gemacht habt und immer noch macht. Fühlt euch gedrückt.",
  ],
  [
    "Danke, Mama und Papa, von uns allen",
    "Wir sagen es viel zu selten: Wir sind froh, dass wir euch haben. Macht euch einen schönen Tag.",
  ],
);

export const pluralWeTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Alles Liebe von uns allen", "Von Herzen", "Bis ganz bald"],
    group(
      "Herzlich",
      [
        "Schönen Heiligabend von uns an euch",
        "Macht es euch gemütlich und genießt den Abend. Wir denken an euch.",
      ],
      [
        "Frohe Weihnachten zum Heiligabend",
        "Wir drücken euch ganz fest und wünschen euch einen schönen Abend.",
      ],
      [
        "Alles Liebe zum Heiligen Abend von uns",
        "Lasst euch reich beschenken und das Essen gut schmecken. Bis bald.",
      ],
    ),
  ),
  christmas: set(
    "Weihnachten",
    ["Frohe Festtage", "Alles Liebe von uns allen", "Bis bald"],
    group(
      "Herzlich",
      [
        "Frohe Weihnachten von uns allen",
        "Wir wünschen euch schöne Feiertage, gutes Essen und ein bisschen Zeit zum Ausruhen.",
      ],
      [
        "Frohe Weihnachten von Familie zu Familie",
        "Lasst es euch gut gehen und genießt die freien Tage. Wir denken an euch.",
      ],
      [
        "Schöne Weihnachten wünschen wir euch",
        "Habt ein paar gemütliche Tage zusammen und kommt gut ins neue Jahr. Wir freuen uns auf euch.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Frohe Weihnachten von Team zu Team",
        "Danke für die schöne Zusammenarbeit in diesem Jahr. Wir wünschen euch erholsame Feiertage.",
      ],
      [
        "Schöne Feiertage euch allen",
        "Schaltet mal richtig ab. Wir freuen uns, wenn wir uns im neuen Jahr wiedersehen.",
      ],
      [
        "Frohes Fest und danke für alles",
        "Es macht Spaß, mit euch zusammenzuarbeiten. Wir wünschen euch ein schönes Weihnachtsfest.",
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
              "Habt einen tollen Abend und kommt gut ins neue Jahr. Wir stoßen auf euch an.",
            ],
            [
              "Einen guten Rutsch wünschen wir euch",
              "Danke für ein schönes Jahr mit euch. Wir freuen uns auf das nächste.",
            ],
            [
              "Kommt gut rüber, liebe Grüße von uns",
              "Wir wünschen euch einen tollen Silvesterabend und für das neue Jahr nur das Beste.",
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
        "Alles Liebe zu eurer Hochzeit von uns",
        "Wir freuen uns so für euch. Genießt euren großen Tag und feiert, was das Zeug hält.",
      ],
      [
        "Herzlichen Glückwunsch, ihr zwei",
        "Für eure gemeinsame Zukunft wünschen wir euch alles Glück der Welt.",
      ],
      [
        "Ihr heiratet, und wir feiern mit",
        "Bleibt so verliebt, wie ihr seid. Wir drücken euch ganz fest.",
      ],
    ),
    group(
      "Kollegial",
      [
        "Alles Gute zur Hochzeit vom ganzen Team",
        "Wir wünschen euch einen traumhaften Tag und schöne Flitterwochen.",
      ],
      [
        "Herzlichen Glückwunsch von uns allen",
        "Genießt eure Hochzeit und denkt bloß nicht an die Arbeit. Wir freuen uns mit euch.",
      ],
      [
        "Die besten Wünsche aus dem Kollegenkreis",
        "Für eure Ehe wünschen wir euch viel Glück und Liebe. Wir wollen unbedingt Fotos sehen.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Auf euch", "Alles Liebe von uns allen", "Von Herzen"],
    group(
      "Herzlich",
      [
        "Alles Liebe zum Hochzeitstag von uns",
        "Schon wieder ein Jahr. Wir freuen uns mit euch und wünschen euch einen schönen Abend zu zweit.",
      ],
      [
        "Herzlichen Glückwunsch zum Hochzeitstag",
        "Schön, dass ihr euch habt. Wir wünschen euch noch viele weitere glückliche Jahre.",
      ],
      [
        "Liebe Grüße von uns zum Hochzeitstag",
        "Macht euch einen tollen Tag und lasst es euch gut gehen. Wir drücken euch.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Auf euch beide", "Alles Liebe von uns allen", "Von Herzen"],
    group(
      "Herzlich",
      [
        "Alles Liebe zum Jahrestag von uns",
        "Ihr seid so ein schönes Paar. Wir wünschen euch einen tollen Tag.",
      ],
      [
        "Herzlichen Glückwunsch zum Jahrestag",
        "Wie die Zeit vergeht. Wir freuen uns mit euch, feiert schön.",
      ],
      [
        "Wir gratulieren zum Jahrestag",
        "Schön, dass ihr euch gefunden habt. Liebe Grüße von uns allen.",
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
        "Herzlichen Glückwunsch von uns an euch",
        "Ihr habt es geschafft, wir freuen uns riesig für euch. Lasst euch feiern.",
      ],
      [
        "Wir sind so stolz auf euch",
        "Die ganze Mühe hat sich gelohnt. Wir freuen uns so für euch.",
      ],
      [
        "Darauf stoßen wir mit euch an",
        "Super gemacht. Wir wussten, dass ihr das schafft.",
      ],
    ),
  ),
  nameday: set(
    "Namenstag",
    ["Alles Liebe von uns allen", "Von Herzen", "Bis bald"],
    group(
      "Herzlich",
      [
        "Alles Liebe zum Namenstag von uns",
        "Wir denken heute an euch und wünschen euch einen richtig schönen Tag.",
      ],
      [
        "Alles Gute zum Namenstag",
        "Wir drücken euch ganz fest. Lasst es euch gut gehen.",
      ],
      [
        "Herzlichen Glückwunsch zum Namenstag",
        "Schön, dass wir euch haben. Habt einen tollen Tag und esst ein Stück Kuchen für uns mit.",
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
              "Wir wissen, was heute für ein Tag ist. Fühlt euch ganz fest gedrückt.",
            ],
            [
              "Ein lieber Gruß von uns an euch",
              "Wir sind heute in Gedanken bei euch. Wenn ihr reden mögt, ruft uns an.",
            ],
            [
              "Alles Liebe für euch von uns",
              "Passt auf euch auf. Ihr könnt euch jederzeit bei uns melden.",
            ],
          ),
          group(
            "Fröhlich",
            [
              "Wir gratulieren euch",
              "Heute wird gefeiert. Wir freuen uns mit euch und wünschen euch einen tollen Tag.",
            ],
            [
              "Wir lassen euch hochleben",
              "Feiert schön und lasst es euch gut gehen. Wir drücken euch.",
            ],
            [
              "Alles Gute für euch von uns",
              "Habt einen wunderschönen Tag und ganz viel Spaß. Wir denken an euch.",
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
              "Vielen lieben Dank von uns",
              "Das war so lieb von euch. Wir haben uns wirklich sehr gefreut.",
            ],
            [
              "Danke euch von uns allen",
              "Ihr habt uns sehr geholfen. Ihr habt was gut bei uns.",
            ],
            [
              "Ein dickes Dankeschön",
              "Ohne euch wären wir aufgeschmissen gewesen. Wir wissen das wirklich zu schätzen.",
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
              "Unser herzliches Beileid",
              "Es tut uns unendlich leid. Wir wünschen euch viel Kraft und sind für euch da.",
            ],
            [
              "In stiller Anteilnahme",
              "Uns fehlen die Worte. Wir denken an euch und drücken euch ganz fest.",
            ],
            [
              "Wir sind in Gedanken bei euch",
              "Es tut uns so leid. Wenn ihr reden möchtet oder etwas braucht, meldet euch jederzeit bei uns.",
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
        "Congratulations on your wedding",
        "We're so happy for you both. Enjoy every minute of your big day.",
      ],
      [
        "To you two, from all of us",
        "We wish you a lifetime of love and happiness together.",
      ],
      [
        "You're getting married, and we can't wait",
        "We're so excited for you both. Have the best day ever.",
      ],
    ),
  ),
  wedding: set(
    "Wedding anniversary",
    ["To you both", "Love from us all", "Warm wishes"],
    group(
      "Warm",
      [
        "Happy wedding anniversary from us",
        "Another year already. We're so happy for you both. Have a lovely evening together.",
      ],
      [
        "Congratulations on your anniversary",
        "Here's to many more happy years for you both. Lots of love from all of us.",
      ],
      [
        "Best anniversary wishes to you both",
        "It's so nice that you two have each other. We hope you have a wonderful day.",
      ],
    ),
  ),
  anniversary: set(
    "Anniversary",
    ["To you both", "Love from us all", "Warm wishes"],
    group(
      "Warm",
      [
        "Happy anniversary from all of us",
        "You make such a lovely couple. We hope you have a great day.",
      ],
      [
        "Happy anniversary, you two",
        "Time flies. We're thinking of you both, enjoy your evening.",
      ],
      [
        "Here's to the two of you, from us",
        "We're so glad you found each other. Have a wonderful day together.",
      ],
    ),
  ),
};
