// One person writes formally: "ich" and "Sie", for one recipient or several.
// Offered only when someone chooses it, never suggested.
import { set, type TextSet } from "./occasion-texts";
import type { OccasionKind } from "./app/occasion-cards";
import { group } from "./wishes";

const newYear = group(
  "Höflich",
  [
    "Ein gutes neues Jahr für Sie",
    "Ich wünsche Ihnen Gesundheit, gute Nachrichten und genug Zeit für das, was Ihnen wichtig ist.",
  ],
  [
    "Auf Ihr neues Jahr",
    "Danke für Ihr Vertrauen in den letzten zwölf Monaten. Ich freue mich auf die nächsten.",
  ],
  [
    "Zum Jahresbeginn für Sie",
    "Möge es ein Jahr werden, in dem Ihnen vieles leichtfällt. Bis hoffentlich bald.",
  ],
);

const parents = group(
  "Höflich",
  [
    "Ein Gruß zu Ihrem Ehrentag",
    "Sie haben mich herzlich aufgenommen. Dafür danke ich Ihnen heute einmal schriftlich.",
  ],
  [
    "Alles Gute für Sie heute",
    "Ich hoffe, Sie werden verwöhnt und müssen keinen Finger rühren.",
  ],
  [
    "Ich danke Ihnen von Herzen",
    "Den Menschen, mit dem ich lebe, haben Sie großgezogen. Das ist Ihnen sehr gut gelungen.",
  ],
);

export const formalTexts: Partial<Record<OccasionKind, TextSet>> = {
  holyeve: set(
    "Heiligabend",
    ["Mit herzlichen Grüßen", "Herzlichst", "Alles Gute"],
    group(
      "Höflich",
      [
        "Einen schönen Heiligabend für Sie",
        "Ich hoffe, Sie sitzen heute Abend in guter Gesellschaft und müssen nirgendwo mehr hin.",
      ],
      [
        "Mit herzlichen Grüßen zum Heiligen Abend",
        "Ich denke heute auch an Sie und wünsche Ihnen ein paar friedliche Stunden.",
      ],
      [
        "Ein stiller Gruß zum Fest",
        "Möge es bei Ihnen ruhig werden, sobald die Kerzen brennen. Ihnen und allen, die bei Ihnen sind, einen schönen Abend.",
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
        "Ich danke Ihnen für die gute Zusammenarbeit in diesem Jahr und wünsche Ihnen erholsame Feiertage.",
      ],
      [
        "Schöne Feiertage für Sie",
        "Ich hoffe, Sie finden zwischen den Jahren Zeit für alles, was sonst zu kurz kommt.",
      ],
      [
        "Mit herzlichen Weihnachtsgrüßen",
        "Ihnen und Ihrer Familie ein friedliches Fest. Ich freue mich auf das Wiedersehen im neuen Jahr.",
      ],
    ),
    group(
      "Persönlich",
      [
        "Ein Weihnachtsgruß für Sie",
        "Schön, dass wir uns kennen. Ich wünsche Ihnen eine warme Stube, gutes Essen und Besuch, über den Sie sich freuen.",
      ],
      [
        "Danke zu Weihnachten",
        "Sie waren in diesem Jahr immer freundlich zu mir. Dafür möchte ich mich vor dem Jahreswechsel noch bedanken.",
      ],
      [
        "Ruhige Festtage für Sie",
        "Genießen Sie die freien Tage. Falls etwas liegen bleibt, bleibt es eben liegen.",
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
              "Kommen Sie gut ins neue Jahr",
              "Ich danke Ihnen für das vergangene Jahr und wünsche Ihnen einen schönen Abend in guter Gesellschaft.",
            ],
            [
              "Zum Jahresausklang für Sie",
              "Ein Jahr geht zu Ende, und ich bin froh, dass ich mich auf Sie verlassen konnte.",
            ],
            [
              "Ein Glas auf Ihr Wohl",
              "Ich hoffe, Sie blicken gern auf dieses Jahr zurück. Falls nicht, ist das nächste schon unterwegs.",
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
        "Herzlichen Glückwunsch zu Ihrer Hochzeit",
        "Für Ihren gemeinsamen Lebensweg wünsche ich Ihnen alles Gute. Genießen Sie diesen Tag.",
      ],
      [
        "Zu Ihrer Vermählung",
        "Auf ein Zuhause, in dem viel gelacht wird und in dem Sie einander gern zuhören. Ich gratuliere Ihnen herzlich.",
      ],
      [
        "Mit den besten Wünschen zur Hochzeit",
        "Mögen Sie sich auch nach vielen Jahren noch gern an heute erinnern. Ich freue mich mit Ihnen.",
      ],
    ),
  ),
  wedding: set(
    "Hochzeitstag",
    ["Mit herzlichen Grüßen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Alles Gute zu Ihrem Hochzeitstag",
        "Ein weiteres gemeinsames Jahr ist ein schöner Grund zum Feiern. Ich gratuliere Ihnen herzlich.",
      ],
      [
        "Auf Ihren Hochzeitstag",
        "Ich hoffe, Sie haben heute Zeit für ein gutes Essen und für einen Blick zurück, der Freude macht.",
      ],
      [
        "Herzliche Grüße zum Hochzeitstag",
        "Für die kommenden Jahre wünsche ich Ihnen Gesundheit und viele ruhige Abende zu zweit.",
      ],
    ),
  ),
  anniversary: set(
    "Jahrestag",
    ["Mit herzlichen Grüßen", "Alles Gute für Sie", "Herzlichst"],
    group(
      "Höflich",
      [
        "Alles Gute zu Ihrem Jahrestag",
        "Ich gratuliere Ihnen herzlich und hoffe, Sie nehmen sich heute Zeit füreinander.",
      ],
      [
        "Zu Ihrem gemeinsamen Tag",
        "Wie schön, dass es heute wieder etwas zu feiern gibt. Auf das nächste Jahr zu zweit wünsche ich Ihnen viel Freude.",
      ],
      [
        "Herzliche Grüße zum Jahrestag",
        "Mögen Ihnen die guten Gespräche nie ausgehen. Ich freue mich mit Ihnen.",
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
              "Ich gratuliere Ihnen herzlich",
              "Hinter diesem Erfolg steckt viel Arbeit. Ich hoffe, Sie nehmen sich Zeit, ihn zu feiern.",
            ],
            [
              "Zu Ihrem besonderen Tag",
              "Sie haben erreicht, was Sie sich vorgenommen hatten. Für alles, was jetzt kommt, wünsche ich Ihnen viel Freude.",
            ],
            [
              "Meinen herzlichen Glückwunsch",
              "So etwas gelingt nicht nebenbei. Sie können stolz darauf sein.",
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
              "Alles Gute für Ihren Ruhestand",
              "Ich habe gern mit Ihnen gearbeitet. Für die neue Zeit wünsche ich Ihnen Gesundheit und einen Kalender, den Sie allein füllen.",
            ],
            [
              "Zum Abschied für Sie",
              "Vielen Dank für Ihren Rat und Ihre Geduld. Beides wird mir fehlen.",
            ],
            [
              "Auf Ihre freie Zeit",
              "Ab jetzt entscheiden Sie, wann der Tag beginnt. Ich gönne es Ihnen von Herzen und bin ein wenig neidisch.",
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
        "Alles Gute zu Ihrem Namenstag",
        "Ihr Name steht heute im Kalender. Ich nehme das gern zum Anlass, Ihnen zu schreiben.",
      ],
      [
        "Ein Gruß zu Ihrem Namenstag",
        "Ich hoffe, der Tag bringt Ihnen etwas Erfreuliches, mit dem Sie nicht gerechnet haben.",
      ],
      [
        "Zum Namenstag für Sie",
        "Gönnen Sie sich heute etwas Gutes. Ich denke an Sie.",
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
              "Ich denke heute an Sie",
              "Ich weiß, welcher Tag heute ist, und wollte Ihnen gern schreiben. Sie müssen nicht antworten.",
            ],
            [
              "Ein Gruß an Sie",
              "Ich hoffe, es geht Ihnen gut und Sie haben heute einen angenehmen Tag.",
            ],
            [
              "Alles Gute für Sie",
              "Auf einen Tag, an den Sie gern zurückdenken.",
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
              "Ich danke Ihnen",
              "Sie haben sich Zeit für mich genommen, obwohl Sie selbst genug zu tun hatten. Das weiß ich zu schätzen.",
            ],
            [
              "Vielen Dank für Ihre Hilfe",
              "Ohne Sie wäre es für mich deutlich schwerer geworden. Das wollte ich Ihnen nicht nur zwischen Tür und Angel sagen.",
            ],
            [
              "Ein herzliches Dankeschön an Sie",
              "Für Ihre Mühe, Ihre Geduld und die freundlichen Worte dabei.",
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
              "Gute Besserung für Sie",
              "Lassen Sie sich die Zeit, die Sie brauchen. Alles andere kann warten.",
            ],
            [
              "Werden Sie bald wieder gesund",
              "Ich hoffe, es geht jeden Tag ein kleines Stück aufwärts. Wenn ich Ihnen etwas abnehmen kann, sagen Sie es mir bitte.",
            ],
            [
              "Ich wünsche Ihnen gute Erholung",
              "Und ruhige Nächte, freundliche Ärzte und bald wieder Appetit.",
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
              "In stiller Anteilnahme für Sie",
              "Mein herzliches Beileid. Ich denke an Sie und Ihre Familie.",
            ],
            [
              "Mein aufrichtiges Mitgefühl",
              "Worte helfen in diesen Tagen wenig. Ich möchte Ihnen trotzdem sagen, dass ich an Sie denke.",
            ],
            [
              "Ich trauere mit Ihnen",
              "Für die kommende Zeit wünsche ich Ihnen Menschen, die bleiben, auch wenn es still wird.",
            ],
          ),
        ],
      },
    ],
    closings: ["Mit herzlichen Grüßen", "In Gedanken bei Ihnen", "Alles Gute"],
  },
};
