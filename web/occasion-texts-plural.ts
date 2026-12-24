// German texts for several recipients at once: "ihr" instead of "du". Same
// rules as in occasion-texts.ts. English needs none of this, and texts for
// couples address both of them anyway. scripts/check_wishes.py refuses any
// "du" in this file.
import type { TextSet } from "./occasion-texts";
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
    ],
    closings: ["Von Herzen", "In Gedanken bei euch", "Bis bald"],
  },
};
