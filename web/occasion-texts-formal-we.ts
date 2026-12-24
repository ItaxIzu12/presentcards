// Several people write formally: "wir" and "Sie".
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Höflich",
  [
    "Ein frohes neues Jahr",
    "Wir wünschen Ihnen und Ihrer Familie Gesundheit, Glück und Zufriedenheit im neuen Jahr.",
  ],
  [
    "Unsere besten Wünsche für das neue Jahr",
    "Vielen Dank für Ihr Vertrauen. Wir freuen uns auf das neue Jahr mit Ihnen.",
  ],
  [
    "Alles Gute zum neuen Jahr von uns",
    "Kommen Sie gut hinein. Wir wünschen Ihnen von Herzen alles Gute.",
  ],
);

const parents = group(
  "Höflich",
  [
    "Herzliche Grüße zum Ehrentag von uns",
    "Wir wünschen Ihnen einen schönen Tag. Lassen Sie sich verwöhnen.",
  ],
  [
    "Vielen Dank für alles",
    "Wir fühlen uns bei Ihnen immer willkommen. Dafür danken wir Ihnen von Herzen.",
  ],
  [
    "Alles Gute für Sie von uns allen",
    "Genießen Sie den Tag. Wir freuen uns auf ein baldiges Wiedersehen.",
  ],
);

export const formalWeTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    group(
      "Höflich",
      [
        "Einen schönen Heiligabend von uns",
        "Wir wünschen Ihnen und Ihrer Familie ein frohes und besinnliches Weihnachtsfest.",
      ],
      [
        "Unsere Grüße zum Heiligen Abend",
        "Genießen Sie einen gemütlichen Abend mit Ihren Lieben. Wir denken an Sie.",
      ],
      [
        "Gesegnete Weihnachten von uns allen",
        "Möge Ihnen dieser Abend Freude und Frieden bringen. Herzliche Grüße von uns.",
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
        "Vielen Dank für die gute Zusammenarbeit in diesem Jahr. Wir wünschen Ihnen erholsame Feiertage.",
      ],
      [
        "Schöne Feiertage von uns allen",
        "Ihnen und Ihrer Familie ein frohes Fest. Wir freuen uns auf das nächste Jahr mit Ihnen.",
      ],
      [
        "Unsere herzlichen Weihnachtsgrüße",
        "Für die Feiertage wünschen wir Ihnen viel Ruhe und schöne Stunden mit Ihrer Familie.",
      ],
    ),
    group(
      "Persönlich",
      [
        "Ein frohes Weihnachtsfest von uns",
        "Genießen Sie die freien Tage und das gute Essen. Wir denken an Sie.",
      ],
      [
        "Frohe Weihnachten für Sie",
        "Vielen Dank für Ihre Freundlichkeit in diesem Jahr. Wir wünschen Ihnen schöne und ruhige Feiertage.",
      ],
      [
        "Alles Gute zu Weihnachten von uns",
        "Wir wünschen Ihnen ein schönes Fest und vor allem Gesundheit.",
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
              "Wir wünschen Ihnen einen schönen Silvesterabend und alles Gute für das neue Jahr.",
            ],
            [
              "Unsere besten Wünsche zum Jahreswechsel",
              "Vielen Dank für das vergangene Jahr mit Ihnen. Kommen Sie gut und gesund ins neue.",
            ],
            [
              "Kommen Sie gut ins neue Jahr",
              "Ihnen und Ihrer Familie viel Glück und Gesundheit. Wir freuen uns auf ein Wiedersehen.",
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
        "Für Ihre gemeinsame Zukunft wünschen wir Ihnen viel Glück und alles Gute.",
      ],
      [
        "Alles Gute zur Vermählung von uns",
        "Wir gratulieren Ihnen herzlich und wünschen Ihnen viele glückliche Jahre miteinander.",
      ],
      [
        "Unsere besten Wünsche zu Ihrer Hochzeit",
        "Genießen Sie diesen besonderen Tag. Wir freuen uns mit Ihnen.",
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
        "Wir wünschen Ihnen einen schönen Tag und noch viele glückliche gemeinsame Jahre.",
      ],
      [
        "Alles Gute zu Ihrem Hochzeitstag von uns",
        "Lassen Sie es sich gut gehen. Wir feiern in Gedanken mit.",
      ],
      [
        "Unsere besten Wünsche zum Hochzeitstag",
        "Für die kommenden Jahre wünschen wir Ihnen beiden Gesundheit und viel Freude miteinander.",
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
        "Wir freuen uns mit Ihnen und wünschen Ihnen einen schönen Tag zu zweit.",
      ],
      [
        "Alles Gute zu Ihrem Jahrestag von uns",
        "Auf viele weitere glückliche Jahre. Wir gratulieren Ihnen von Herzen.",
      ],
      [
        "Unsere besten Wünsche zum Jahrestag",
        "Genießen Sie den Tag. Von uns Ihnen beiden alles Liebe und Gute.",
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
              "Herzlichen Glückwunsch von uns",
              "Wir gratulieren Ihnen zu diesem Erfolg und wünschen Ihnen weiterhin alles Gute.",
            ],
            [
              "Unseren herzlichen Glückwunsch",
              "Das haben Sie sich verdient. Für Ihre weiteren Pläne wünschen wir Ihnen viel Erfolg.",
            ],
            [
              "Herzliche Gratulation von uns allen",
              "Eine beeindruckende Leistung. Wir freuen uns sehr für Sie.",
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
              "Alles Gute zum Ruhestand von uns",
              "Wir wünschen Ihnen Gesundheit und viel Zeit für alles, was Ihnen Freude macht.",
            ],
            [
              "Vielen Dank und alles Gute",
              "Es war uns eine Freude, mit Ihnen zusammenzuarbeiten. Sie werden uns fehlen.",
            ],
            [
              "Unsere besten Wünsche für den Ruhestand",
              "Genießen Sie diesen neuen Lebensabschnitt. Kommen Sie uns gern einmal besuchen.",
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
        "Alles Gute zum Namenstag von uns",
        "Wir wünschen Ihnen einen schönen Tag, Gesundheit und Gottes Segen.",
      ],
      [
        "Herzlichen Glückwunsch zum Namenstag",
        "Lassen Sie es sich heute gut gehen. Herzliche Grüße von uns allen.",
      ],
      [
        "Unsere besten Wünsche zu Ihrem Namenstag",
        "Wir denken heute an Sie und wünschen Ihnen von Herzen alles Gute.",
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
              "Wir denken an Sie",
              "Heute sind wir mit unseren Gedanken bei Ihnen. Wir wünschen Ihnen viel Kraft.",
            ],
            [
              "Herzliche Grüße von uns",
              "Wir hoffen, es geht Ihnen gut. Haben Sie einen schönen Tag.",
            ],
            [
              "Alles Gute für Sie von uns",
              "Genießen Sie Ihren besonderen Tag. Wir freuen uns mit Ihnen.",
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
              "Vielen Dank von uns",
              "Wir danken Ihnen herzlich für Ihre Unterstützung. Das hat uns sehr geholfen.",
            ],
            [
              "Herzlichen Dank für Ihre Hilfe",
              "Das war sehr freundlich von Ihnen. Wir wissen das sehr zu schätzen.",
            ],
            [
              "Ein herzliches Dankeschön von uns allen",
              "Danke, dass Sie sich so viel Zeit für uns genommen haben.",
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
              "Gute Besserung von uns",
              "Wir wünschen Ihnen, dass Sie bald wieder ganz gesund sind. Erholen Sie sich gut.",
            ],
            [
              "Werden Sie bald wieder gesund",
              "Nehmen Sie sich die Zeit, die Sie brauchen. Wenn wir helfen können, melden Sie sich bitte.",
            ],
            [
              "Alles Gute und schnelle Genesung",
              "Wir denken an Sie und wünschen Ihnen viel Kraft und Geduld.",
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
              "Herzliches Beileid von uns allen",
              "Wir sprechen Ihnen und Ihrer Familie unser tiefes Mitgefühl aus.",
            ],
            [
              "In stiller Anteilnahme",
              "Wir sind in Gedanken bei Ihnen und wünschen Ihnen viel Kraft in dieser schweren Zeit.",
            ],
            [
              "Unser aufrichtiges Beileid",
              "Es tut uns sehr leid. Wenn wir etwas für Sie tun können, lassen Sie es uns bitte wissen.",
            ],
          ),
        ],
      },
    ],
    closings: ["Mit herzlichen Grüßen", "In Gedanken bei Ihnen", "Alles Gute"],
  },
};
