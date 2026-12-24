// Several people write formally: "wir" and "Sie".
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Höflich",
  [
    "Ein gutes neues Jahr wünschen wir Ihnen",
    "Gesundheit, gute Nachrichten und genug Zeit für das, was Ihnen wichtig ist.",
  ],
  [
    "Auf Ihr neues Jahr, von uns allen",
    "Wir danken Ihnen für Ihr Vertrauen und freuen uns auf die nächsten zwölf Monate mit Ihnen.",
  ],
  [
    "Unsere besten Wünsche zum Jahresbeginn",
    "Möge Ihnen in diesem Jahr vieles leichtfallen. Bis hoffentlich bald.",
  ],
);

const parents = group(
  "Höflich",
  [
    "Unser Gruß zu Ihrem Ehrentag",
    "Wir hoffen, Sie werden heute verwöhnt und müssen keinen Finger rühren.",
  ],
  [
    "Wir danken Ihnen von Herzen",
    "Für Ihre Herzlichkeit und für jedes Mal, bei dem noch ein Teller mehr auf dem Tisch stand.",
  ],
  [
    "Alles Gute für Sie heute, von uns",
    "Machen Sie es sich schön. Wir freuen uns auf das nächste Wiedersehen.",
  ],
);

export const formalWeTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    group(
      "Höflich",
      [
        "Einen schönen Heiligabend wünschen wir Ihnen",
        "Wir hoffen, Sie haben es heute Abend warm und in guter Gesellschaft.",
      ],
      [
        "Unsere Grüße zum Heiligen Abend",
        "Wir denken heute auch an Sie. Möge es ein friedlicher Abend werden.",
      ],
      [
        "Von uns für Sie, zum Heiligen Abend",
        "Kommen Sie zur Ruhe. Alles andere hat Zeit bis nach den Feiertagen.",
      ],
    ),
  ),
  christmas: set(
    "Weihnachten",
    ["Frohe Festtage", "Mit herzlichen Grüßen", "Herzlichst"],
    group(
      "Höflich",
      [
        "Frohe Weihnachten wünschen wir Ihnen",
        "Vielen Dank für die gute Zusammenarbeit in diesem Jahr. Wir freuen uns auf das nächste mit Ihnen.",
      ],
      [
        "Unsere Weihnachtsgrüße an Sie",
        "Ihnen und Ihrer Familie erholsame Feiertage und einen ruhigen Übergang ins neue Jahr.",
      ],
      [
        "Schöne Feiertage von uns allen",
        "Wir danken Ihnen für Ihr Vertrauen und hoffen, Sie finden jetzt Zeit für das, was sonst zu kurz kommt.",
      ],
    ),
    group(
      "Persönlich",
      [
        "Ein Weihnachtsgruß von uns an Sie",
        "Schön, dass wir Sie kennen. Machen Sie es sich warm und gemütlich.",
      ],
      [
        "Danke zum Weihnachtsfest",
        "Sie waren in diesem Jahr oft für uns da. Dafür möchten wir uns bei Ihnen bedanken.",
      ],
      [
        "Ruhige Festtage wünschen wir",
        "Schauen Sie im neuen Jahr gern einmal bei uns vorbei, der Kaffee ist schnell gekocht.",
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
              "Kommen Sie gut ins neue Jahr, wünschen wir",
              "Wir danken Ihnen für das vergangene Jahr und hoffen, Sie haben einen schönen letzten Abend.",
            ],
            [
              "Unser Gruß zum Jahresausklang",
              "Es war gut, Sie in diesem Jahr an unserer Seite zu wissen.",
            ],
            [
              "Auf Ihr Wohl, von uns allen",
              "Wir stoßen heute auch auf Sie an. Bis bald im neuen Jahr.",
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
        "Unseren herzlichen Glückwunsch zu Ihrer Hochzeit",
        "Für Ihren gemeinsamen Lebensweg wünschen wir Ihnen alles Gute.",
      ],
      [
        "Zu Ihrer Hochzeit, von uns allen",
        "Wir freuen uns mit Ihnen. Genießen Sie den Tag, und lassen Sie sich danach ruhig Zeit mit der Rückkehr in den Alltag.",
      ],
      [
        "Unsere besten Wünsche zur Vermählung",
        "Auf Geduld an schweren Tagen, Leichtigkeit an allen anderen und immer ein offenes Ohr füreinander.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Mit herzlichen Grüßen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Alles Gute zu Ihrem Hochzeitstag, von uns",
        "Ein weiteres gemeinsames Jahr, zu dem wir Ihnen herzlich gratulieren.",
      ],
      [
        "Unsere Grüße zu Ihrem Hochzeitstag",
        "Wir hoffen, Sie lassen es sich heute gut gehen, mit einem Essen, bei dem andere den Abwasch machen.",
      ],
      [
        "Wir gratulieren zum Hochzeitstag",
        "Für die Jahre, die kommen, wünschen wir Ihnen Gesundheit und viel Freude aneinander.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Mit herzlichen Grüßen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Alles Gute zu Ihrem Jahrestag, von uns",
        "Wir gratulieren Ihnen herzlich und freuen uns mit Ihnen.",
      ],
      [
        "Unsere Grüße zum Jahrestag",
        "Wir hoffen, Sie haben heute Zeit füreinander und einen Grund mehr zum Anstoßen.",
      ],
      [
        "Zum Jahrestag die besten Wünsche",
        "Möge das nächste gemeinsame Jahr Ihnen viel Schönes bringen. Das wünschen wir Ihnen beiden.",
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
              "Wir gratulieren Ihnen herzlich",
              "Hinter diesem Erfolg steckt viel Arbeit. Wir hoffen, Sie nehmen sich Zeit zum Feiern.",
            ],
            [
              "Unseren Respekt und unsere Glückwünsche",
              "Sie haben erreicht, was Sie sich vorgenommen hatten. Wir freuen uns mit Ihnen.",
            ],
            [
              "Zu Ihrem Erfolg, von uns allen",
              "Sie können stolz darauf sein. Für alles Weitere drücken wir Ihnen die Daumen.",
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
              "Alles Gute für Ihren Ruhestand, von uns",
              "Wir haben gern mit Ihnen gearbeitet. Schauen Sie vorbei, wenn Ihnen der Kaffee fehlt.",
            ],
            [
              "Zum Abschied von uns allen",
              "Vielen Dank für Ihr Wissen, Ihre Ruhe und Ihre Geduld mit uns. Sie werden uns fehlen.",
            ],
            [
              "Auf Ihre freie Zeit, wünschen wir",
              "Kein Wecker, kein Postfach, keine Besprechung. Genießen Sie es.",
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
        "Alles Gute zu Ihrem Namenstag, von uns",
        "Ihr Name steht heute im Kalender, und wir schreiben Ihnen gern dazu.",
      ],
      [
        "Unser Gruß zu Ihrem Namenstag",
        "Wir hoffen, der Tag bringt Ihnen eine kleine Freude, mit der Sie nicht gerechnet haben.",
      ],
      [
        "Zum Namenstag denken wir an Sie",
        "Gönnen Sie sich heute etwas Gutes.",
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
              "Wir denken heute an Sie",
              "Wir wissen, welcher Tag heute ist, und wollten Ihnen gern schreiben. Sie müssen nicht antworten.",
            ],
            [
              "Ein Gruß von uns an Sie",
              "Wir hoffen, es geht Ihnen gut und der Tag wird freundlich zu Ihnen.",
            ],
            [
              "Alles Gute für Sie, von uns allen",
              "Auf einen Tag, an den Sie sich gern erinnern.",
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
              "Wir danken Ihnen",
              "Sie haben sich viel Zeit für uns genommen. Das wissen wir zu schätzen.",
            ],
            [
              "Vielen Dank für Ihre Hilfe, von uns allen",
              "Ohne Sie wäre es für uns deutlich schwerer geworden.",
            ],
            [
              "Unser herzliches Dankeschön an Sie",
              "Für Ihre Mühe und dafür, dass Sie dabei immer freundlich geblieben sind.",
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
              "Gute Besserung wünschen wir Ihnen",
              "Lassen Sie sich Zeit. Um alles andere kümmern wir uns gern.",
            ],
            [
              "Werden Sie in Ruhe gesund",
              "Wir hoffen, es geht jeden Tag ein Stück aufwärts. Wenn wir Ihnen etwas abnehmen können, melden Sie sich bitte.",
            ],
            [
              "Unsere Genesungswünsche für Sie",
              "Ruhige Nächte, freundliche Ärzte und bald wieder Appetit.",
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
              "In stiller Anteilnahme, wir alle",
              "Unser herzliches Beileid. Wir denken an Sie und Ihre Familie.",
            ],
            [
              "Unser aufrichtiges Mitgefühl",
              "Worte helfen in diesen Tagen wenig. Wir möchten Ihnen trotzdem sagen, dass wir an Sie denken.",
            ],
            [
              "Wir trauern mit Ihnen",
              "Wenn Sie in der nächsten Zeit Hilfe brauchen, sind wir für Sie da.",
            ],
          ),
        ],
      },
    ],
    closings: ["Mit herzlichen Grüßen", "In Gedanken bei Ihnen", "Alles Gute"],
  },
};
