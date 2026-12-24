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
        "Ein Tag für euch",
        "Heute kümmert ihr euch bitte um gar nichts. Sagt mir, worauf ihr Lust habt, und ich mache den Rest.",
      ],
      [
        "Danke euch",
        "Ihr macht nie viele Worte um das, was ihr für andere tut. Deshalb schreibe ich es auf: Danke.",
      ],
      [
        "Für die besten Ratgeber",
        "Ich frage euch immer noch gern, auch wenn ich danach manchmal etwas anderes mache.",
      ],
    ),
  ],
};

const newYear = [
  group(
    "Herzlich",
    [
      "Alles Gute für euer neues Jahr",
      "Ich wünsche euch Gesundheit, freie Wochenenden und Gründe, zusammen am Tisch sitzen zu bleiben.",
    ],
    [
      "Auf ein gutes Jahr für euch",
      "Hoffentlich sehen wir uns im neuen Jahr öfter. Den ersten Termin dürft ihr aussuchen.",
    ],
    [
      "Ein neues Jahr für euch alle",
      "Mehr von dem, was euch Freude macht, und weniger von dem, was nur erledigt werden muss.",
    ],
  ),
  group(
    "Elegant",
    [
      "Zum neuen Jahr",
      "Auf gute Nachrichten, verlässliche Menschen und genug Zeit füreinander. Euch alles Gute.",
    ],
    [
      "Mit den besten Wünschen für euch",
      "Ich danke euch für das vergangene Jahr und freue mich auf das, was wir im kommenden teilen.",
    ],
    [
      "Euch ein gesundes neues Jahr",
      "Alles Weitere darf sich in Ruhe ergeben.",
    ],
  ),
  group(
    "Kollegial",
    [
      "Auf ein gutes gemeinsames Jahr",
      "Danke euch für die Zusammenarbeit. Im neuen Jahr gern wieder, nur mit weniger Besprechungen.",
    ],
    [
      "Euch einen ruhigen Start",
      "Das Postfach wartet bis nach den freien Tagen. Kommt ausgeschlafen zurück.",
    ],
    [
      "Alles Gute dem ganzen Team",
      "Auf Aufgaben, die Spaß machen, und Freitage, an denen ihr pünktlich geht.",
    ],
  ),
];

const marriageFamily = group(
  "Familie",
  [
    "Für euch zwei, von der Familie",
    "Heute wächst unsere Familie, und ich freue mich über jeden, der dazukommt. Willkommen, und alles Liebe euch beiden.",
  ],
  [
    "Ihr zwei",
    "Ich mag, wie ihr miteinander seid, auch wenn es mal nicht nach Plan läuft. Behaltet das.",
  ],
  [
    "Mit Freude und einem Taschentuch",
    "Falls ich heute weine, liegt es nicht am Wind. Ich hab euch lieb.",
  ],
);

const marriageFriends = group(
  "Von Freunden",
  [
    "Ihr macht das wirklich",
    "Und ich freue mich darüber mehr, als ich in einer Karte unterbringe. Den Rest sage ich euch auf der Tanzfläche.",
  ],
  [
    "Auf euch zwei",
    "Ich mag euch einzeln sehr und zusammen noch mehr. Hebt mir einen Tanz auf.",
  ],
  [
    "Vom Freundeskreis",
    "Wir versprechen, bei den Reden nur die harmlosen Geschichten zu erzählen. Alles Liebe für euch.",
  ],
);

const marriageHumour = group(
  "Mit Humor",
  [
    "Glückwunsch, ihr zwei",
    "Ab heute ist es amtlich: Wer den Müll runterbringt, wird in guten wie in schlechten Zeiten verhandelt.",
  ],
  [
    "Ja gesagt",
    "Die wichtigste Frage des Tages ist beantwortet. Bleibt noch: Wann wird die Torte angeschnitten?",
  ],
  [
    "Für frisch Verheiratete",
    "Ein Tipp für die ersten Jahre: zwei Bettdecken. Alles andere findet ihr selbst heraus.",
  ],
);

const marriageTeam = group(
  "Kollegial",
  [
    "Herzlichen Glückwunsch zur Hochzeit",
    "Wir halten hier die Stellung. Genießt euren Tag und die Zeit danach, und bringt uns ein Foto mit.",
  ],
  [
    "Alles Gute zur Vermählung",
    "Für euren gemeinsamen Weg die besten Wünsche aus dem Kollegenkreis. Die Arbeit läuft euch nicht weg.",
  ],
  [
    "Auf euch beide",
    "Viel Freude an eurem großen Tag, und danach ein paar Wochen, in denen niemand etwas von euch will.",
  ],
);

const weddingParents = group(
  "Für die Eltern",
  [
    "Zu eurem Hochzeitstag, Mama und Papa",
    "Ein Jahr mehr, das ihr miteinander geschafft habt. Ich freue mich mit euch und hab euch lieb.",
  ],
  [
    "Auf euch beide",
    "Vieles, was ich über das Zusammenleben weiß, habe ich bei euch gesehen. Danke, und feiert schön.",
  ],
  [
    "Heute seid ihr dran",
    "Geht essen, bestellt Nachtisch und ruft ausnahmsweise nicht an, ob bei uns alles in Ordnung ist. Es ist alles in Ordnung.",
  ],
);

const marriageFamilyEn = group(
  "Family",
  [
    "For you two, from the family",
    "Our family is growing today, and I couldn't be happier about it. Welcome, and all my love to you both.",
  ],
  [
    "The two of you",
    "I love how you are with each other, even when things don't go to plan. Keep that.",
  ],
  [
    "With joy and a handkerchief",
    "If I cry today, it isn't the wind. I love you both.",
  ],
);

const marriageFriendsEn = group(
  "From friends",
  [
    "You're really doing this",
    "And I'm happier about it than a card can hold. I'll tell you the rest on the dance floor.",
  ],
  [
    "Here's to you two",
    "I like each of you a lot, and the two of you together even more. Save me a dance.",
  ],
  [
    "From all of us",
    "We promise to tell only the harmless stories in the speeches. All our love.",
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
              "Einen schönen Heiligabend euch allen",
              "Ich hoffe, bei euch brennt ein Licht, es riecht nach etwas Gutem und niemand schaut mehr auf die Uhr.",
            ],
            [
              "Heute Abend denke ich an euch",
              "Ich schicke eine Umarmung für jeden am Tisch und freue mich, bald von euch zu hören.",
            ],
            [
              "Für euch zum Heiligen Abend",
              "Der Einkauf ist erledigt oder eben nicht. Ab jetzt zählt nur noch, dass ihr zusammensitzt.",
            ],
          ),
          group(
            "Elegant",
            [
              "Euch einen stillen Heiligen Abend",
              "Möge es ruhig werden, sobald die Kerzen brennen. Ich wünsche euch Stunden, an die ihr gern zurückdenkt.",
            ],
            [
              "Mit herzlichen Grüßen an euch alle",
              "Danke für eure Freundschaft in diesem Jahr. Euch und allen, die heute dabei sind, einen friedlichen Abend.",
            ],
            [
              "Ein Licht für euch",
              "Heute Abend gehen meine Gedanken zu den Menschen, die mir nahe sind. Eine Kerze brennt auch für euch.",
            ],
          ),
          group(
            "Humorvoll",
            [
              "Wer hat das Klebeband",
              "Falls es bei euch auch gerade gesucht wird: Es liegt immer unter dem Geschenkpapier. Habt einen schönen Abend.",
            ],
            [
              "Kurz vor der Bescherung bei euch",
              "Falls Socken dabei sind: alle überrascht schauen, danke sagen, anziehen.",
            ],
            [
              "Nehmt euch zweimal",
              "Was auch immer bei euch auf den Tisch kommt, heute zählt niemand mit.",
            ],
          ),
          group(
            "Nach einem schweren Jahr",
            [
              "Ein stiller Gruß an euch",
              "Dieser Abend kann wehtun, wenn ein Platz leer bleibt. Ich denke an euch und bin erreichbar, auch spät.",
            ],
            [
              "Ihr müsst heute nichts",
              "Kein Festessen, keine gute Laune. Macht es euch so, wie es für euch geht.",
            ],
            [
              "In Gedanken bei euch",
              "Wenn ihr heute Abend Gesellschaft möchtet, ruft an. Ich komme auch nur zum Schweigen vorbei.",
            ],
          ),
          group(
            "Aus der Ferne",
            [
              "Heute wäre ich gern bei euch",
              "Stellt mir in Gedanken einen Teller hin. Ich rufe später an und will alles ganz genau hören.",
            ],
            [
              "Ein Gruß an euren Tisch",
              "Ich bin heute Abend woanders und trotzdem bei euch. Trinkt ein Glas für mich mit.",
            ],
            [
              "Heiligabend aus der Ferne",
              "Die Strecke zwischen uns ist heute länger als sonst. Diese Karte war schneller als ich.",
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
              "Frohe Weihnachten euch allen",
              "Ich hoffe, ihr habt ein paar Tage, an denen niemand etwas von euch will und keiner auf die Uhr schaut.",
            ],
            [
              "Ein Weihnachtsgruß für euch",
              "Ich denke an euch und stelle mir vor, dass bei euch gerade jemand lacht und jemand noch ein Stück Kuchen nimmt.",
            ],
            [
              "Schöne Feiertage bei euch",
              "Habt es warm, esst gut und lasst das Telefon ruhig einmal klingeln.",
            ],
          ),
          group(
            "Elegant",
            [
              "Euch besinnliche Feiertage",
              "Zum Fest wünsche ich euch stille Stunden, warmes Licht und Zeit füreinander. Danke für alles, was wir in diesem Jahr geteilt haben.",
            ],
            [
              "Zu Weihnachten alles Gute für euch",
              "Am Ende eines Jahres merke ich, wem ich viel verdanke. Ihr gehört dazu.",
            ],
            [
              "Ein friedliches Fest",
              "Möge es bei euch ruhig zugehen und das neue Jahr sanft beginnen.",
            ],
          ),
          group(
            "Humorvoll",
            [
              "Der Baum steht",
              "Ob gerade, ist eine andere Frage. Ich hoffe, eurer hält durch, bis alle Fotos gemacht sind.",
            ],
            [
              "Drei Tage Essen",
              "Teilt euch die Reste gut ein. Oder ladet mich ein, dann ist das Problem schnell gelöst.",
            ],
            [
              "Frohes Fest in eurem Trubel",
              "Falls es laut wird bei euch: Das gehört so. Falls es leise ist, schläft vermutlich jemand auf dem Sofa.",
            ],
          ),
          group(
            "Kollegial",
            [
              "Frohe Weihnachten dem ganzen Team",
              "Danke für ein Jahr, in dem ich gern mit euch gearbeitet habe. Klappt die Rechner zu und lasst sie bis Januar zu.",
            ],
            [
              "Genießt die freien Tage",
              "Alles, was jetzt noch offen ist, darf es bis zum neuen Jahr bleiben.",
            ],
            [
              "Danke euch zum Jahresende",
              "Für die gute Zusammenarbeit. Erholt euch gut, der Januar kommt früh genug.",
            ],
          ),
          group(
            "Nach einem schweren Jahr",
            [
              "Ein stiller Weihnachtsgruß an euch",
              "Weihnachten kann schwer sein, wenn jemand fehlt. Ich denke an euch. Wenn ihr reden möchtet, ruft mich an.",
            ],
            [
              "Ruhige Tage für euch",
              "Ihr müsst nicht in Stimmung sein. Vielleicht tut euch ein Spaziergang gut, ich komme gern mit.",
            ],
            [
              "Ich denke an euch",
              "Haltet zusammen und macht nur, was sich richtig anfühlt.",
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
              "Guten Rutsch euch allen",
              "Habt einen schönen letzten Abend und genug zu essen bis Mitternacht. Wir hören uns im neuen Jahr.",
            ],
            [
              "Auf euch, zum letzten Abend im Jahr",
              "Ich stoße heute auch auf euch an. Schön, dass es euch in meinem Jahr gab.",
            ],
            [
              "Kommt gut hinüber",
              "Nehmt mit, was an diesem Jahr gut war. Den Rest dürft ihr heute Nacht stehen lassen.",
            ],
          ),
          group(
            "Elegant",
            [
              "Ein Glas auf euch",
              "Zum Ausklang des Jahres danke ich euch für gute Gespräche und eure Verlässlichkeit.",
            ],
            [
              "Euch einen festlichen Abend",
              "Mögen die letzten Stunden leicht werden, mit einem gemeinsamen Blick in den Himmel um zwölf.",
            ],
            [
              "Zum Ausklang des Jahres",
              "Ich bin froh, dass wir uns kennen. Habt einen schönen Abend miteinander.",
            ],
          ),
          group(
            "Humorvoll",
            [
              "Zählt ohne mich herunter",
              "Von zehn an, und bitte alle im gleichen Tempo. Wer zu früh jubelt, räumt auf.",
            ],
            [
              "Letzte Runde für dieses Jahr",
              "Gute Vorsätze gelten erst ab morgen. Der Nachtisch gehört euch.",
            ],
            [
              "Raclette bei euch",
              "Mögen alle Pfännchen voll sein und niemand das falsche nehmen.",
            ],
          ),
          group(
            "Kollegial",
            [
              "Feierabend für euch alle",
              "Danke für die gute Zusammenarbeit. Kommt gut ins neue Jahr, wir sehen uns ausgeschlafen wieder.",
            ],
            [
              "Das Jahr ist geschafft",
              "Was heute noch offen ist, läuft euch bis Januar nicht weg.",
            ],
            [
              "Guten Rutsch dem ganzen Team",
              "Stoßt auf euch an, ihr habt es verdient.",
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
                "Ein Jahr mehr, in dem ihr euch füreinander entschieden habt, auch an den Tagen, an denen es nicht leicht war. Das feiere ich heute gern mit euch.",
              ],
              [
                "Auf euch zwei",
                "Nehmt euch heute Zeit nur für euch. Der Abwasch, die Post und alle anderen dürfen bis morgen warten.",
              ],
              [
                "Schön, dass ihr euch habt",
                "Ich freue mich, dass ihr zusammen seid, und hoffe, ihr habt heute einen Abend ganz nach eurem Geschmack.",
              ],
            ),
          group(
              "Elegant",
              [
                "Zu eurem Hochzeitstag",
                "Auf alles, was ihr miteinander aufgebaut habt, und auf das, was ihr euch noch vorgenommen habt.",
              ],
              [
                "Auf viele weitere gemeinsame Jahre",
                "Mögen sie euch ruhige Morgen bringen, gute Gespräche und immer wieder einen Grund, miteinander anzustoßen.",
              ],
              [
                "Für euren gemeinsamen Weg",
                "Heute ist ein guter Tag, um kurz stehen zu bleiben und zurückzuschauen. Ich wünsche euch, dass euch gefällt, was ihr seht.",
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
                "Auf viele weitere gemeinsame Jahre",
                "Ich freue mich, dass ihr zwei euch gefunden habt. Macht euch heute einen schönen Tag.",
              ],
              [
                "Alles Liebe zu eurem Jahrestag",
                "Ein Jahr mehr zu zweit. Ich hoffe, ihr stoßt heute darauf an und denkt dabei nur an euch.",
              ],
              [
                "Euch beiden alles Gute",
                "Behaltet eure kleinen Gewohnheiten, die niemand sonst versteht. Und erlaubt euch jedes Jahr eine neue.",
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
              "Ihr habt es geschafft",
              "Ich freue mich riesig mit euch. Feiert das, bevor ihr euch das nächste Ziel sucht.",
            ],
            [
              "Ein großer Tag für euch",
              "Dahinter steckt mehr Arbeit, als die meisten sehen. Seid stolz auf euch, ich bin es auch.",
            ],
            [
              "Darauf stoßen wir alle an",
              "Ihr hattet euch das vorgenommen, und jetzt ist es da. Erzählt mir alles, wenn ihr wieder Luft habt.",
            ],
          ),
          group(
            "Elegant",
            [
              "Herzlichen Glückwunsch euch allen",
              "Zu dem, was ihr zusammen erreicht habt, und zu der Ausdauer, die es gebraucht hat.",
            ],
            [
              "Zu eurem besonderen Tag",
              "Ich gratuliere euch herzlich und bin gespannt, was ihr als Nächstes vorhabt.",
            ],
            [
              "Mit Respekt und Freude für euch",
              "So etwas gelingt nur, wenn alle mitziehen. Das habt ihr getan.",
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
              "Alles Liebe euch zum Namenstag",
              "Eure Namen stehen heute im Kalender, und ich nehme das gern als Anlass, euch zu schreiben.",
            ],
            [
              "Heute ist euer Tag",
              "Gönnt euch etwas Gutes, am besten mit Sahne.",
            ],
            [
              "Ein Gruß zu eurem Namenstag",
              "Ich hoffe, heute bringt euch jemand zum Lachen. Im Zweifel ihr euch gegenseitig.",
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
              "Ein Gruß an euch",
              "Ich weiß, welcher Tag heute ist. Ihr müsst nicht antworten, ich wollte euch nur schreiben.",
            ],
            [
              "Heute denke ich an euch",
              "Wenn ihr reden möchtet, ruft mich an. Wenn nicht, ist das auch gut.",
            ],
            [
              "An diesem Tag bei euch",
              "Wenigstens in Gedanken. Ich hoffe, ihr seid heute nicht allein.",
            ],
          ),
          group(
            "Fröhlich",
            [
              "Ein Tag zum Feiern für euch",
              "Ich habe mir das Datum gemerkt und freue mich mit euch. Macht euch einen schönen Tag.",
            ],
            [
              "Heute wird auf euch angestoßen",
              "Hebt mir ein Stück Kuchen auf.",
            ],
            [
              "Euch alles Gute für heute",
              "Auf einen Tag, an den ihr gern zurückdenkt.",
            ],
          ),
          group(
            "Dankbar",
            [
              "Danke euch allen",
              "Ihr habt mir sehr geholfen. Ich habe das nicht für selbstverständlich gehalten.",
            ],
            [
              "Das war großartig von euch",
              "Ohne euch hätte ich es nicht geschafft. Beim nächsten Mal bin ich dran.",
            ],
            [
              "Ein Dankeschön an euch",
              "Für eure Zeit, eure Geduld und dafür, dass niemand gefragt hat, wie lange es noch dauert.",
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
                "To the two of you",
                "If it all gets a bit much today, slip away for five minutes, just you two. The party will still be there.",
              ],
              [
                "On your wedding day",
                "I'm so happy for you both. Dance until your shoes hurt, then take them off and carry on.",
              ],
              [
                "With all my love to you both",
                "May you still catch each other's eye across a crowded room many years from now, and know exactly what the other one is thinking.",
              ],
            ),
          group(
              "Elegant",
              [
                "For your life together",
                "I wish you a home where you are both heard, with as much room for your own dreams as for the ones you share.",
              ],
              [
                "Congratulations on your marriage",
                "Patience for the hard days, lightness for all the others, and always something new to discover in each other.",
              ],
              [
                "To your shared path",
                "I hope you'll always have someone beside you who listens, on the hard days as much as on the good ones.",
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
                "Happy wedding anniversary",
                "Another year of choosing each other, on the easy days and the other ones. I'm glad to celebrate that with you.",
              ],
              [
                "To you two",
                "Take tonight for yourselves. The dishes, the post and the rest of us can wait until tomorrow.",
              ],
              [
                "So good that you have each other",
                "I hope you get an evening exactly the way you both like it.",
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
                "To many more years together",
                "I'm glad you two found each other. Have a lovely day, just the way you like it.",
              ],
              [
                "Happy anniversary to you both",
                "One more year side by side. I hope you raise a glass to it tonight.",
              ],
              [
                "All the best to you two",
                "Keep the little habits nobody else understands, and allow yourselves a new one every year.",
              ],
            ),
        ],
      },
    ],
    closings: ["To you both", "With love", "Yours"],
  },
};
