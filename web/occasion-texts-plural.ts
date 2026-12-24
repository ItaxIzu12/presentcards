// One person writes to several: "ihr" instead of "du". Same rules as in
// occasion-texts.ts. English says "you" either way, so only the cards for
// couples have texts of their own there.
import { from, only, some, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const parents = {
  closings: ["Hab euch lieb", "Von Herzen", "Euer Kind"],
  groups: [
    group(
      "Herzlich",
      [
        "Alles Liebe für euch",
        "Danke, dass ihr immer für mich da seid. Ich hab euch ganz doll lieb.",
      ],
      [
        "Für die besten Eltern der Welt",
        "Danke für alles, was ihr für mich gemacht habt und immer noch macht. Fühlt euch gedrückt.",
      ],
      [
        "Danke, Mama und Papa",
        "Ich sage es viel zu selten: Ihr seid toll. Macht euch heute einen schönen Tag.",
      ],
    ),
  ],
};

const newYear = [
  group(
    "Herzlich",
    [
      "Frohes neues Jahr, ihr Lieben",
      "Ich wünsche euch Gesundheit, Glück und ganz viele schöne Momente. Bis hoffentlich bald.",
    ],
    [
      "Ein gutes neues Jahr für euch",
      "Alles Liebe für euch alle. Auf ein gesundes und glückliches Jahr.",
    ],
    [
      "Alles Gute fürs neue Jahr",
      "Kommt gut rein und bleibt gesund. Lasst uns bald zusammen anstoßen.",
    ],
  ),
  group(
    "Elegant",
    [
      "Ein frohes und gesundes neues Jahr",
      "Für das neue Jahr wünsche ich euch von Herzen Glück und Zufriedenheit.",
    ],
    [
      "Die besten Wünsche für euch",
      "Möge das neue Jahr euch Gesundheit, Glück und Erfolg bringen.",
    ],
    [
      "Alles Gute zum neuen Jahr",
      "Euch und euren Familien nur das Beste und viel Freude.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Frohes neues Jahr, liebes Team",
      "Auf ein gutes Jahr und weiterhin so gute Zusammenarbeit. Kommt gut rein.",
    ],
    [
      "Euch einen guten Start",
      "Hoffentlich hattet ihr schöne freie Tage. Alles Gute für das neue Jahr.",
    ],
    [
      "Ein gesundes neues Jahr euch allen",
      "Viel Glück, Erfolg und Gesundheit. Ich freue mich auf das nächste Jahr mit euch.",
    ],
  ),
];

const marriageFamily = group(
  "Familie",
  [
    "Herzlichen Glückwunsch, ihr zwei",
    "Ich freue mich so, dass unsere Familie größer wird. Hab euch beide lieb.",
  ],
  [
    "Alles Liebe zu eurem großen Tag",
    "Ich bin so stolz auf euch und wünsche euch alles Glück der Welt.",
  ],
  [
    "Heute brauche ich Taschentücher",
    "Ich freue mich von ganzem Herzen für euch. Bleibt so glücklich, wie ihr seid.",
  ],
);

const marriageFriends = group(
  "Von Freunden",
  [
    "Endlich heiratet ihr",
    "Ich freue mich riesig für euch. Heute wird gefeiert, bis die Füße wehtun.",
  ],
  [
    "Auf euch zwei",
    "Ihr seid einfach ein tolles Paar. Alles Liebe und eine traumhafte Hochzeit.",
  ],
  [
    "Alles Liebe von euren Freunden",
    "Bleibt genau so, wie ihr seid. Auf euch und auf eine lange Nacht.",
  ],
);

const marriageHumour = group(
  "Mit Humor",
  [
    "Selbst schuld",
    "Jetzt kommt ihr da nicht mehr raus. Herzlichen Glückwunsch und ganz viel Glück.",
  ],
  [
    "Ihr habt es wirklich getan",
    "Glückwunsch. Den Rest klärt ihr jetzt bitte unter euch.",
  ],
  [
    "Frisch verheiratet",
    "Glückwunsch. Ab sofort wird jeden Abend zu zweit überlegt, was es zu essen gibt.",
  ],
);

const marriageTeam = group(
  "Kollegial",
  [
    "Herzlichen Glückwunsch zur Hochzeit",
    "Alles Gute von uns aus der Firma. Genießt euren großen Tag und die Flitterwochen.",
  ],
  [
    "Alles Gute zur Vermählung",
    "Für eure gemeinsame Zukunft viel Glück und nur das Beste.",
  ],
  [
    "Die besten Wünsche für euch beide",
    "Feiert schön und genießt jede Minute. Herzliche Grüße aus dem Kollegenkreis.",
  ],
);

const weddingParents = group(
  "Für die Eltern",
  [
    "Alles Liebe zum Hochzeitstag, Mama und Papa",
    "So viele Jahre zusammen, das ist toll. Ich hab euch lieb.",
  ],
  [
    "Herzlichen Glückwunsch, ihr zwei",
    "Ich bin froh, dass ich euch als Eltern habe. Feiert schön heute.",
  ],
  [
    "Für das beste Ehepaar",
    "Macht euch einen schönen Tag und lasst es euch gut gehen. Fühlt euch gedrückt.",
  ],
);

const marriageFamilyEn = group(
  "Family",
  [
    "Congratulations, you two",
    "I'm so happy that our family is growing. Love you both.",
  ],
  [
    "On your big day",
    "I'm so proud of you and wish you all the happiness in the world.",
  ],
  [
    "I'm going to need tissues",
    "I'm so happy for you both. Have the most wonderful day.",
  ],
);

const marriageFriendsEn = group(
  "From friends",
  [
    "You're finally getting married",
    "I'm so excited for you. Tonight we dance until our feet hurt.",
  ],
  [
    "To the two of you",
    "You make such a great couple. All my love, and have a fantastic wedding.",
  ],
  [
    "Love from your friends",
    "Stay exactly the way you are. Here's to you, and to a long night.",
  ],
);

export const pluralTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: {
    topics: [
      {
        name: "Heiligabend",
        groups: [
          group(
            "Herzlich",
            [
              "Schönen Heiligabend, ihr Lieben",
              "Macht es euch gemütlich und genießt den Abend zusammen. Frohe Weihnachten.",
            ],
            [
              "Frohe Weihnachten euch allen",
              "Ich denke heute an euch und drücke euch ganz fest. Habt einen schönen Abend.",
            ],
            [
              "Alles Liebe zum Heiligen Abend",
              "Lasst euch reich beschenken und das Essen gut schmecken.",
            ],
          ),
          group(
            "Elegant",
            [
              "Einen besinnlichen Heiligabend",
              "Ich wünsche euch ein friedliches und frohes Weihnachtsfest.",
            ],
            [
              "Herzliche Grüße zum Heiligen Abend",
              "Danke für eure Freundschaft. Euch einen ruhigen Abend und gesegnete Weihnachten.",
            ],
            [
              "Frohe und gesegnete Weihnachten",
              "Möge dieser Abend euch Freude und Frieden bringen.",
            ],
          ),
          group(
            "Humorvoll",
            [
              "Ho, ho, ho",
              "Ich hoffe, ihr wart alle brav. Falls nicht, frohe Weihnachten trotzdem.",
            ],
            [
              "Frohe Bescherung euch allen",
              "Freut euch auch über die Socken. Habt einen schönen Heiligabend.",
            ],
            [
              "Lasst es euch schmecken",
              "Kalorien zählen heute nicht. Schönen Heiligabend und esst für mich mit.",
            ],
          ),
          group(
            "Nach einem schweren Jahr",
            [
              "Ich denke heute an euch",
              "Der Heiligabend ist dieses Mal bestimmt schwer für euch. Fühlt euch umarmt. Ihr könnt mich jederzeit anrufen.",
            ],
            [
              "Ein lieber Gruß zum Heiligabend",
              "Ihr müsst heute nicht in Weihnachtsstimmung sein. Macht einfach das, was euch guttut.",
            ],
            [
              "Ihr seid nicht allein",
              "Wenn ihr heute reden mögt oder Gesellschaft braucht, meldet euch bei mir. Ich bin da.",
            ],
          ),
          group(
            "Aus der Ferne",
            [
              "Heute wäre ich gern bei euch",
              "Schade, dass wir nicht zusammen feiern können. Ich rufe euch später an. Frohe Weihnachten.",
            ],
            [
              "Frohe Weihnachten aus der Ferne",
              "Ich vermisse euch heute besonders. Habt trotzdem einen schönen Abend und lasst euch drücken.",
            ],
            [
              "Liebe Weihnachtsgrüße an euch",
              "Auch wenn ich heute nicht dabei bin, denke ich an euch. Wir sehen uns hoffentlich ganz bald.",
            ],
          ),
        ],
      },
    ],
    closings: ["Alles Liebe euch allen", "Von Herzen", "Bis ganz bald"],
  },
  christmas: {
    topics: [
      {
        name: "Weihnachten",
        groups: [
          group(
            "Herzlich",
            [
              "Frohe Weihnachten, ihr Lieben",
              "Ich wünsche euch schöne Feiertage, gutes Essen und ein bisschen Zeit zum Ausruhen.",
            ],
            [
              "Frohe Weihnachten und alles Liebe",
              "Lasst es euch gut gehen und genießt die freien Tage. Ich denke an euch.",
            ],
            [
              "Schöne Weihnachten für euch",
              "Habt ein paar gemütliche Tage zusammen und kommt gut ins neue Jahr.",
            ],
          ),
          group(
            "Elegant",
            [
              "Besinnliche Weihnachten",
              "Ich wünsche euch ein ruhiges Fest und alles Gute für das neue Jahr.",
            ],
            [
              "Ein frohes und gesegnetes Weihnachtsfest",
              "Von Herzen wünsche ich euch schöne Feiertage, Gesundheit und einen guten Start ins neue Jahr.",
            ],
            [
              "Herzliche Weihnachtsgrüße an euch",
              "Danke für das vergangene Jahr. Euch allen ein schönes Fest.",
            ],
          ),
          group(
            "Humorvoll",
            [
              "O Tannenbaum",
              "Kommt gut durch die Feiertage und streitet euch nicht um den letzten Lebkuchen.",
            ],
            [
              "Frohes Fest und guten Appetit",
              "Esst so viel ihr könnt, die Diät startet erst im Januar.",
            ],
            [
              "Fröhliche Weihnachten",
              "Ich hoffe, euer Baum steht noch und die Kinder oder die Katze lassen ihn heil.",
            ],
          ),
          group(
            "Kollegial",
            [
              "Frohe Weihnachten, liebes Team",
              "Danke für die schöne Zusammenarbeit in diesem Jahr. Genießt die freien Tage und erholt euch gut.",
            ],
            [
              "Schöne Feiertage euch allen",
              "Ich wünsche euch ein paar entspannte Tage mit euren Familien. Wir sehen uns im neuen Jahr.",
            ],
            [
              "Frohes Fest und guten Rutsch",
              "Vielen Dank für dieses Jahr. Lasst die Arbeit jetzt mal liegen und macht es euch gemütlich.",
            ],
          ),
          group(
            "Nach einem schweren Jahr",
            [
              "Ich denke an euch",
              "Dieses Weihnachten ist bestimmt nicht einfach für euch. Fühlt euch fest gedrückt. Ich bin für euch da, auch an den Feiertagen.",
            ],
            [
              "Ein lieber Weihnachtsgruß",
              "Ich hoffe, ihr habt trotz allem ein paar schöne Stunden. Wenn ihr reden möchtet, ruft mich jederzeit an.",
            ],
            [
              "Ruhige Weihnachten für euch",
              "Es war ein schweres Jahr. Ich wünsche euch viel Kraft und dass ihr euch gegenseitig habt.",
            ],
          ),
          some("Familie", from("Weihnachten").groups[1].texts[0], from("Weihnachten").groups[1].texts[2]),
        ],
      },
    ],
    closings: ["Frohe Festtage euch allen", "Von Herzen", "Bis bald"],
  },
  silvester: {
    topics: [
      {
        name: "Silvester",
        groups: [
          group(
            "Herzlich",
            [
              "Guten Rutsch, ihr Lieben",
              "Habt einen tollen Abend und kommt gut ins neue Jahr. Wir hören uns.",
            ],
            [
              "Einen guten Rutsch euch allen",
              "Danke für ein schönes Jahr mit euch. Ich stoße heute auf euch an.",
            ],
            [
              "Kommt gut rüber",
              "Habt einen tollen Silvesterabend, und für das neue Jahr nur das Beste.",
            ],
          ),
          group(
            "Elegant",
            [
              "Einen schönen Jahreswechsel",
              "Ich wünsche euch einen festlichen Abend und ein gesundes, glückliches neues Jahr.",
            ],
            [
              "Die besten Wünsche zum Jahreswechsel",
              "Alles Gute für euch alle. Kommt gut ins neue Jahr.",
            ],
            [
              "Alles Gute zu Silvester",
              "Euch einen schönen Ausklang und einen guten Start ins neue Jahr.",
            ],
          ),
          group(
            "Humorvoll",
            [
              "Guten Rutsch, aber fallt nicht hin",
              "Feiert schön und trinkt nicht zu viel. Oder doch, ist ja nur einmal im Jahr.",
            ],
            [
              "Prost, ihr Lieben",
              "Auf das alte Jahr, auf das neue Jahr und auf euch. Lasst es krachen.",
            ],
            [
              "Lasst die Korken knallen",
              "Habt einen lustigen Abend und viel Raclette. Bis nächstes Jahr.",
            ],
          ),
          group(
            "Kollegial",
            [
              "Guten Rutsch, liebes Team",
              "Danke für die gute Zusammenarbeit. Erholt euch gut, wir sehen uns im Januar.",
            ],
            [
              "Euch einen guten Start ins neue Jahr",
              "Schaltet mal richtig ab und feiert schön. Bis nächstes Jahr.",
            ],
            [
              "Guten Rutsch in die Runde",
              "Einen schönen Silvesterabend für euch und alles Gute für das neue Jahr.",
            ],
          ),
        ],
      },
      { name: "Neues Jahr", groups: newYear },
    ],
    closings: ["Feiert schön", "Von Herzen", "Bis nächstes Jahr", "Auf ein gutes Jahr"],
  },
  newyear: {
    topics: [{ name: "Neujahr", groups: newYear }],
    closings: ["Auf ein gutes Jahr", "Von Herzen", "Bis bald"],
  },
  marriage: {
    topics: [
      {
        name: "Hochzeit",
        groups: [
          ...from("Hochzeit").groups,
          marriageHumour,
          marriageFamily,
          marriageFriends,
          marriageTeam,
        ],
      },
    ],
    closings: ["Alles Liebe für euch", "Von Herzen", "Auf euch beide"],
  },
  wedding: {
    topics: [
      {
        name: "Hochzeitstag",
        groups: [
          group(
              "Herzlich",
              [
                "Alles Liebe zum Hochzeitstag",
                "Schon wieder ein Jahr. Ich freue mich mit euch und wünsche euch einen schönen Abend zu zweit.",
              ],
              [
                "Herzlichen Glückwunsch zum Hochzeitstag",
                "Schön, dass ihr euch habt. Auf viele weitere glückliche Jahre.",
              ],
              [
                "Liebe Grüße zum Hochzeitstag",
                "Macht euch einen tollen Tag und lasst es euch gut gehen.",
              ],
            ),
          group(
              "Elegant",
              [
                "Alles Gute zu eurem Hochzeitstag",
                "Ich gratuliere euch herzlich und wünsche euch weiterhin viel Glück miteinander.",
              ],
              [
                "Die besten Wünsche zum Hochzeitstag",
                "Mögen noch viele gesunde und glückliche gemeinsame Jahre folgen.",
              ],
              [
                "Herzliche Glückwünsche für euch beide",
                "Für die nächsten Jahre wünsche ich euch Liebe, Gesundheit und viel Freude.",
              ],
            ),
          weddingParents,
        ],
      },
    ],
    closings: ["Auf euch", "Von Herzen", "Alles Liebe"],
  },
  anniversary: {
    topics: [
      {
        name: "Jahrestag",
        groups: [
          group(
              "Herzlich",
              [
                "Alles Liebe zum Jahrestag",
                "Ihr seid so ein schönes Paar. Macht euch heute einen tollen Tag.",
              ],
              [
                "Herzlichen Glückwunsch zum Jahrestag",
                "Wie die Zeit vergeht. Auf euch und auf viele weitere Jahre.",
              ],
              [
                "Happy Jahrestag, ihr zwei",
                "Schön, dass ihr euch gefunden habt. Feiert schön.",
              ],
            ),
        ],
      },
    ],
    closings: ["Auf euch beide", "Von Herzen", "Alles Liebe"],
  },
  mothersday: { topics: [{ name: "Muttertag", groups: parents.groups }], closings: parents.closings },
  fathersday: { topics: [{ name: "Vatertag", groups: parents.groups }], closings: parents.closings },
  milestone: {
    topics: [
      {
        name: "Geschafft",
        groups: [
          group(
            "Herzlich",
            [
              "Herzlichen Glückwunsch",
              "Ihr habt es geschafft, ich freue mich riesig für euch. Lasst euch feiern.",
            ],
            [
              "Ich bin so stolz auf euch",
              "Ihr habt so viel dafür getan, und jetzt hat es geklappt. Genießt den Moment.",
            ],
            [
              "Darauf stoßen wir an",
              "Super gemacht. Ich freue mich mit euch und bin gespannt, was als Nächstes kommt.",
            ],
          ),
          group(
            "Elegant",
            [
              "Meinen herzlichen Glückwunsch",
              "Eine tolle Leistung. Ich gratuliere euch und wünsche euch weiterhin viel Erfolg.",
            ],
            [
              "Herzliche Gratulation",
              "Alles Gute für euren neuen Abschnitt, viel Glück und Freude dabei.",
            ],
            [
              "Glückwunsch zu eurem Erfolg",
              "Ich freue mich sehr für euch und wünsche euch für die Zukunft nur das Beste.",
            ],
          ),
        ],
      },
      from("Neues Zuhause"),
      {
        name: "Geburt",
        groups: [some("Herzlich", from("Geburt & Taufe").groups[0].texts[1], from("Geburt & Taufe").groups[0].texts[2])],
      },
    ],
    closings: ["Stolz auf euch", "Von Herzen", "Weiter so"],
  },
  nameday: {
    topics: [
      {
        name: "Namenstag",
        groups: [
          group(
            "Herzlich",
            [
              "Alles Liebe zum Namenstag",
              "Ich denke heute an euch und wünsche euch einen richtig schönen Tag.",
            ],
            [
              "Alles Gute zum Namenstag",
              "Lasst es euch heute gut gehen und gönnt euch was Leckeres.",
            ],
            [
              "Herzlichen Glückwunsch zum Namenstag",
              "Schön, dass es euch gibt. Habt einen tollen Tag.",
            ],
          ),
        ],
      },
    ],
    closings: ["Alles Liebe euch", "Von Herzen", "Bis bald"],
  },
  custom: {
    topics: [
      {
        name: "Ein Gruß",
        groups: [
          group(
            "Ruhig",
            [
              "Ich denke an euch",
              "Ich weiß, was heute für ein Tag ist. Fühlt euch ganz fest gedrückt.",
            ],
            [
              "Ein lieber Gruß für euch",
              "Ich bin heute in Gedanken bei euch. Wenn ihr reden mögt, ruft mich an.",
            ],
            [
              "Alles Liebe für euch heute",
              "Ich hoffe, ihr seid heute nicht allein. Passt auf euch auf.",
            ],
          ),
          group(
            "Fröhlich",
            [
              "Herzlichen Glückwunsch",
              "Heute wird gefeiert. Ich freue mich mit euch und wünsche euch einen tollen Tag.",
            ],
            [
              "Hoch sollt ihr leben",
              "Alles Gute, lasst euch feiern und genießt den Tag.",
            ],
            [
              "Alles Gute für euch",
              "Habt einen wunderschönen Tag und ganz viel Spaß.",
            ],
          ),
          group(
            "Dankbar",
            [
              "Danke euch von Herzen",
              "Ihr habt mir sehr geholfen. Ich weiß das wirklich zu schätzen.",
            ],
            [
              "Ihr seid die Besten",
              "Tausend Dank für eure Hilfe. Ohne euch wäre ich aufgeschmissen gewesen.",
            ],
            [
              "Vielen lieben Dank",
              "Das war so lieb von euch. Ihr habt was gut bei mir.",
            ],
          ),
        ],
      },
      only("Ostern", "Familie"),
      only("Mondneujahr", "Familie"),
      only("Beileid", "Erinnerung"),
    ],
    closings: ["Von Herzen", "In Gedanken bei euch", "Bis bald"],
  },
};

export const pluralTextsEn: Partial<Record<OccasionKind, TextSet>> = {
  marriage: {
    topics: [
      {
        name: "Wedding",
        groups: [
          group(
              "Warm",
              [
                "Congratulations on your wedding",
                "I'm so happy for you both. Enjoy every minute of your big day.",
              ],
              [
                "Congratulations, you two",
                "Wishing you a lifetime of love and happiness together. Have an amazing day.",
              ],
              [
                "Today's the day",
                "I'm so excited for you both. Have the best day ever.",
              ],
            ),
          group(
              "Elegant",
              [
                "With all good wishes on your wedding day",
                "I wish you both a long and happy marriage, full of love and laughter.",
              ],
              [
                "Warmest congratulations to you both",
                "May you have many happy years together.",
              ],
              [
                "Best wishes for your future together",
                "All my love to you both on this special day.",
              ],
            ),
          marriageFriendsEn,
          marriageFamilyEn,
        ],
      },
    ],
    closings: ["All my love to you both", "Yours", "To you two"],
  },
  wedding: {
    topics: [
      {
        name: "Wedding anniversary",
        groups: [
          group(
              "Warm",
              [
                "Happy anniversary",
                "Another year already. I'm so happy for you both. Have a lovely evening together.",
              ],
              [
                "Happy wedding anniversary to you both",
                "Here's to many more happy years. Enjoy your day.",
              ],
              [
                "Congratulations on your anniversary",
                "It's so nice that you two have each other. Have a wonderful day.",
              ],
            ),
        ],
      },
    ],
    closings: ["To you both", "With love", "Yours"],
  },
  anniversary: {
    topics: [
      {
        name: "Anniversary",
        groups: [
          group(
              "Warm",
              [
                "Happy anniversary, you two",
                "You make such a lovely couple. Have a great day.",
              ],
              [
                "Congratulations on another year",
                "Time flies. Here's to you both and to many more years.",
              ],
              [
                "Here's to the two of you",
                "I'm so glad you found each other. Enjoy your evening.",
              ],
            ),
        ],
      },
    ],
    closings: ["To you both", "With love", "Yours"],
  },
};
