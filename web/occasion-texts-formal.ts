// One person writes formally: "ich" and "Sie", for one recipient or several.
// Offered only when someone chooses it, never suggested.
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Höflich",
  [
    "Ein frohes neues Jahr",
    "Ich wünsche Ihnen und Ihrer Familie Gesundheit, Glück und Zufriedenheit im neuen Jahr.",
  ],
  [
    "Die besten Wünsche für das neue Jahr",
    "Vielen Dank für das Vertrauen und die gute Zusammenarbeit. Ich freue mich auf das neue Jahr mit Ihnen.",
  ],
  [
    "Alles Gute zum neuen Jahr",
    "Kommen Sie gut hinein. Für das neue Jahr wünsche ich Ihnen von Herzen alles Gute.",
  ],
);

const parents = group(
  "Höflich",
  [
    "Herzliche Grüße zum Ehrentag",
    "Vielen Dank, dass Sie mich so freundlich in die Familie aufgenommen haben. Ich wünsche Ihnen einen schönen Tag.",
  ],
  [
    "Alles Gute für Sie",
    "Lassen Sie sich heute verwöhnen und genießen Sie den Tag mit Ihrer Familie.",
  ],
  [
    "Vielen Dank für alles",
    "Ich fühle mich bei Ihnen immer willkommen. Dafür danke ich Ihnen von Herzen.",
  ],
);

export const formalTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    group(
      "Höflich",
      [
        "Einen schönen Heiligabend",
        "Ich wünsche Ihnen und Ihrer Familie ein frohes und besinnliches Weihnachtsfest.",
      ],
      [
        "Herzliche Grüße zum Heiligen Abend",
        "Genießen Sie einen gemütlichen Abend im Kreis Ihrer Lieben. Frohe Weihnachten.",
      ],
      [
        "Gesegnete Weihnachten",
        "Möge dieser Abend Ihnen und Ihrer Familie Freude und Frieden bringen.",
      ],
    ),
  ),
  christmas: set(
    "Weihnachten",
    ["Frohe Festtage", "Mit herzlichen Grüßen", "Herzlichst"],
    group(
      "Höflich",
      [
        "Frohe Weihnachten und ein gutes neues Jahr",
        "Vielen Dank für die gute Zusammenarbeit in diesem Jahr. Ich wünsche Ihnen erholsame Feiertage.",
      ],
      [
        "Schöne Feiertage",
        "Ihnen und Ihrer Familie ein frohes Fest und einen guten Rutsch ins neue Jahr.",
      ],
      [
        "Herzliche Weihnachtsgrüße",
        "Für die Feiertage wünsche ich Ihnen viel Ruhe und schöne Stunden mit Ihrer Familie.",
      ],
    ),
    group(
      "Persönlich",
      [
        "Ein frohes Weihnachtsfest",
        "Genießen Sie die freien Tage, gutes Essen und die Zeit mit Ihren Liebsten.",
      ],
      [
        "Frohe Weihnachten für Sie",
        "Vielen Dank für Ihre Freundlichkeit in diesem Jahr. Ich wünsche Ihnen schöne und ruhige Feiertage.",
      ],
      [
        "Alles Gute zu Weihnachten",
        "Ich wünsche Ihnen von Herzen ein schönes Fest und vor allem Gesundheit.",
      ],
    ),
  ),
  silvester: {
    topics: [
      {
        name: "Silvester",
        groups: [
          group(
            "Höflich",
            [
              "Einen guten Rutsch ins neue Jahr",
              "Ich wünsche Ihnen einen schönen Silvesterabend und alles Gute für das neue Jahr.",
            ],
            [
              "Die besten Wünsche zum Jahreswechsel",
              "Vielen Dank für das vergangene Jahr. Kommen Sie gut und gesund ins neue.",
            ],
            [
              "Kommen Sie gut ins neue Jahr",
              "Ihnen und Ihrer Familie viel Glück und Gesundheit. Ich freue mich auf ein Wiedersehen.",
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
    closings: ["Mit herzlichen Grüßen", "Auf ein gutes Jahr", "Herzlichst"],
  },
  newyear: set(
    "Neujahr",
    ["Mit herzlichen Grüßen", "Auf ein gutes Jahr", "Herzlichst"],
    newYear,
  ),
  marriage: set(
    "Hochzeit",
    ["Mit herzlichen Glückwünschen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Herzlichen Glückwunsch zur Hochzeit",
        "Für Ihre gemeinsame Zukunft wünsche ich Ihnen viel Glück und alles Gute.",
      ],
      [
        "Alles Gute zur Vermählung",
        "Ich gratuliere Ihnen herzlich und wünsche Ihnen viele glückliche Jahre miteinander.",
      ],
      [
        "Die besten Wünsche zu Ihrer Hochzeit",
        "Genießen Sie diesen besonderen Tag mit Ihrer Familie und Ihren Freunden.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Mit herzlichen Grüßen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Herzlichen Glückwunsch zum Hochzeitstag",
        "Ich wünsche Ihnen einen schönen Tag und noch viele glückliche gemeinsame Jahre.",
      ],
      [
        "Alles Gute zu Ihrem Hochzeitstag",
        "Lassen Sie es sich heute gut gehen und feiern Sie schön.",
      ],
      [
        "Die besten Wünsche zum Hochzeitstag",
        "Für die kommenden Jahre wünsche ich Ihnen beiden Gesundheit und viel Freude miteinander.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Mit herzlichen Grüßen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Herzlichen Glückwunsch zum Jahrestag",
        "Ich freue mich mit Ihnen und wünsche Ihnen einen schönen Tag zu zweit.",
      ],
      [
        "Alles Gute zu Ihrem Jahrestag",
        "Auf viele weitere glückliche Jahre. Ich gratuliere Ihnen von Herzen.",
      ],
      [
        "Die besten Wünsche zum Jahrestag",
        "Genießen Sie den Tag. Ihnen beiden alles Liebe und Gute.",
      ],
    ),
  ),
  mothersday: set(
    "Muttertag",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    parents,
  ),
  fathersday: set(
    "Vatertag",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    parents,
  ),
  milestone: {
    topics: [
      {
        name: "Geschafft",
        groups: [
          group(
            "Höflich",
            [
              "Herzlichen Glückwunsch",
              "Ich gratuliere Ihnen zu diesem Erfolg und wünsche Ihnen weiterhin alles Gute.",
            ],
            [
              "Meinen herzlichen Glückwunsch",
              "Das haben Sie sich verdient. Für Ihre weiteren Pläne wünsche ich Ihnen viel Erfolg.",
            ],
            [
              "Herzliche Gratulation",
              "Eine beeindruckende Leistung. Ich freue mich sehr für Sie.",
            ],
          ),
        ],
      },
      {
        name: "Ruhestand",
        groups: [
          group(
            "Höflich",
            [
              "Alles Gute zum Ruhestand",
              "Ich wünsche Ihnen Gesundheit und viel Zeit für alles, was Ihnen Freude macht.",
            ],
            [
              "Vielen Dank und alles Gute",
              "Es war mir eine Freude, mit Ihnen zusammenzuarbeiten. Genießen Sie Ihren Ruhestand.",
            ],
            [
              "Die besten Wünsche für den Ruhestand",
              "Jetzt beginnt ein neuer Lebensabschnitt. Ich wünsche Ihnen dafür nur das Beste.",
            ],
          ),
        ],
      },
    ],
    closings: ["Mit herzlichen Glückwünschen", "Herzlichst", "Alles Gute für Sie"],
  },
  nameday: set(
    "Namenstag",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    group(
      "Höflich",
      [
        "Alles Gute zum Namenstag",
        "Ich wünsche Ihnen einen schönen Tag, Gesundheit und Gottes Segen.",
      ],
      [
        "Herzlichen Glückwunsch zum Namenstag",
        "Lassen Sie es sich heute gut gehen. Herzliche Grüße an Sie und Ihre Familie.",
      ],
      [
        "Die besten Wünsche zu Ihrem Namenstag",
        "Ich denke heute an Sie und wünsche Ihnen von Herzen alles Gute.",
      ],
    ),
  ),
  custom: {
    topics: [
      {
        name: "Ein Gruß",
        groups: [
          group(
            "Höflich",
            [
              "Ich denke an Sie",
              "Heute bin ich mit meinen Gedanken bei Ihnen. Ich wünsche Ihnen viel Kraft.",
            ],
            [
              "Herzliche Grüße",
              "Ich hoffe, es geht Ihnen gut. Haben Sie einen schönen Tag.",
            ],
            [
              "Alles Gute für Sie",
              "Genießen Sie Ihren besonderen Tag. Ich freue mich mit Ihnen.",
            ],
          ),
        ],
      },
      {
        name: "Dankeschön",
        groups: [
          group(
            "Höflich",
            [
              "Vielen Dank",
              "Ich danke Ihnen herzlich für Ihre Unterstützung. Das hat mir sehr geholfen.",
            ],
            [
              "Herzlichen Dank für Ihre Hilfe",
              "Das war sehr freundlich von Ihnen. Ich weiß das sehr zu schätzen.",
            ],
            [
              "Ein herzliches Dankeschön",
              "Danke, dass Sie sich so viel Zeit für mich genommen haben.",
            ],
          ),
        ],
      },
      {
        name: "Gute Besserung",
        groups: [
          group(
            "Höflich",
            [
              "Gute Besserung",
              "Ich wünsche Ihnen, dass Sie bald wieder ganz gesund sind. Erholen Sie sich gut.",
            ],
            [
              "Werden Sie bald wieder gesund",
              "Nehmen Sie sich die Zeit, die Sie brauchen. Wenn ich helfen kann, melden Sie sich bitte.",
            ],
            [
              "Alles Gute und schnelle Genesung",
              "Ich denke an Sie und wünsche Ihnen viel Kraft und Geduld.",
            ],
          ),
        ],
      },
      {
        name: "Beileid",
        groups: [
          group(
            "Höflich",
            [
              "Herzliches Beileid",
              "Ich spreche Ihnen und Ihrer Familie mein tiefes Mitgefühl aus.",
            ],
            [
              "In stiller Anteilnahme",
              "Ich bin in Gedanken bei Ihnen und wünsche Ihnen viel Kraft in dieser schweren Zeit.",
            ],
            [
              "Mein aufrichtiges Beileid",
              "Es tut mir sehr leid. Wenn ich etwas für Sie tun kann, lassen Sie es mich bitte wissen.",
            ],
          ),
        ],
      },
    ],
    closings: ["Mit herzlichen Grüßen", "In Gedanken bei Ihnen", "Alles Gute"],
  },
};
